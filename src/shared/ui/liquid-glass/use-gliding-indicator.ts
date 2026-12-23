import { useLayoutEffect, type RefObject } from 'react'

/** Speed of the follow motion, per second. Higher is faster. */
const FOLLOW_RATE = 11
/** How fast the lens rises from the bar and settles back. */
const LIFT_RATE = 13
/** Longest time step. After a slow frame the lens carries on from where it was instead of jumping ahead. */
const MAX_STEP = 1 / 40

interface Box {
  left: number
  width: number
}

interface Follower {
  position: number
  velocity: number
  /** Point the position chases. It chases the target itself, which rounds off the start. */
  lead: number
  leadVelocity: number
}

export function createFollower(value: number): Follower {
  return { position: value, velocity: 0, lead: value, leadVelocity: 0 }
}

function chase(value: number, velocity: number, target: number, rate: number, step: number) {
  // Exact step of a critically damped spring: no overshoot at any frame rate.
  const offset = value - target
  const momentum = (velocity + rate * offset) * step
  const decay = Math.exp(-rate * step)
  return {
    value: target + (offset + momentum) * decay,
    velocity: (velocity - rate * momentum) * decay,
  }
}

/** Speeds up, slows down, and keeps its speed when the target changes on the way. */
export function stepFollower(follower: Follower, target: number, elapsed: number) {
  const step = Math.min(elapsed, MAX_STEP)
  const lead = chase(follower.lead, follower.leadVelocity, target, FOLLOW_RATE, step)
  follower.lead = lead.value
  follower.leadVelocity = lead.velocity
  const next = chase(follower.position, follower.velocity, follower.lead, FOLLOW_RATE, step)
  follower.position = next.value
  follower.velocity = next.velocity
}

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

interface GlidingIndicatorRefs {
  /** Positioned box that holds the options, the pill and the lens. */
  contentRef: RefObject<HTMLElement | null>
  scrollerRef: RefObject<HTMLElement | null>
  pillRef: RefObject<HTMLElement | null>
  lensRef: RefObject<HTMLElement | null>
  lensBodyRef: RefObject<HTMLElement | null>
  /** Refraction filter of the lens. It has to match the size of the option. */
  lensFilterRef: RefObject<SVGFilterElement | null>
}

/**
 * Moves one shared highlight between options.
 *
 * The active option is read from the DOM, so Radix tabs, `aria-current` links and
 * `aria-pressed` buttons all work. The motion is a spring and not a timed animation:
 * a new click or a change in the bar's width only moves the target.
 */
export function useGlidingIndicator(
  { contentRef, scrollerRef, pillRef, lensRef, lensBodyRef, lensFilterRef }: GlidingIndicatorRefs,
  activeSelector: string
) {
  useLayoutEffect(() => {
    const content = contentRef.current
    const scroller = scrollerRef.current
    const pill = pillRef.current
    const lens = lensRef.current
    const lensBody = lensBodyRef.current
    if (!content || !scroller || !pill || !lens || !lensBody) return

    let activeElement: HTMLElement | null = null
    let target: Box | null = null
    let center = createFollower(0)
    let width = createFollower(0)
    let lift = 0
    let frame = 0
    let lastTime = 0
    let contentWidth = 0

    const draw = () => {
      if (!target) return
      const left = center.position - width.position / 2
      const right = contentWidth - left - width.position
      const glass = Math.min(1, lift * 2.5)
      pill.style.clipPath = `inset(0px ${right}px 0px ${left}px round 999px)`
      pill.style.opacity = String(1 - glass * 0.6)
      lens.style.visibility = glass > 0 ? 'visible' : 'hidden'
      if (glass <= 0) return
      const stretch = 1 + Math.min(0.24, Math.abs(center.velocity) / 9000)
      lens.style.transform = `translateX(${center.position - target.width / 2}px)`
      lensBody.style.transform = `scale(${(width.position / target.width) * stretch}, ${1 + lift * 0.14})`
      lensBody.style.opacity = String(glass)
    }

    const tick = (time: number) => {
      frame = 0
      if (!target) return
      const elapsed = lastTime ? Math.max(0, (time - lastTime) / 1000) : 1 / 60
      lastTime = time
      const goal = target.left + target.width / 2
      stepFollower(center, goal, elapsed)
      stepFollower(width, target.width, elapsed)
      const remaining = Math.max(Math.abs(center.position - goal), Math.abs(width.position - target.width))
      const liftGoal = remaining > 3 ? 1 : 0
      lift += (liftGoal - lift) * (1 - Math.exp(-LIFT_RATE * Math.min(elapsed, MAX_STEP)))
      if (remaining < 0.2 && lift < 0.01) {
        settle()
        return
      }
      draw()
      frame = window.requestAnimationFrame(tick)
    }

    const settle = () => {
      window.cancelAnimationFrame(frame)
      frame = 0
      lastTime = 0
      lift = 0
      if (!target) return
      center = createFollower(target.left + target.width / 2)
      width = createFollower(target.width)
      draw()
    }

    const revealActive = (box: Box, smooth: boolean) => {
      if (scroller.scrollWidth <= scroller.clientWidth + 1) return
      const left = box.left - (scroller.clientWidth - box.width) / 2
      scroller.scrollTo?.({ left, behavior: smooth ? 'smooth' : 'auto' })
    }

    const sync = () => {
      const next = content.querySelector<HTMLElement>(activeSelector)
      if (!next) {
        window.cancelAnimationFrame(frame)
        frame = 0
        lastTime = 0
        lift = 0
        activeElement = null
        target = null
        pill.style.opacity = '0'
        lens.style.visibility = 'hidden'
        return
      }
      const contentBox = content.getBoundingClientRect()
      const nextBox = next.getBoundingClientRect()
      // The bar is inside a hidden panel. It is measured again when the panel shows.
      if (!nextBox.width) return
      const box = { left: nextBox.left - contentBox.left, width: nextBox.width }
      const moved = next !== activeElement
      const placed = target !== null
      activeElement = next
      target = box
      contentWidth = contentBox.width

      const filter = lensFilterRef.current
      lens.style.width = `${box.width}px`
      for (const node of filter ? [filter, filter.querySelector('feImage')] : []) {
        node?.setAttribute('width', String(Math.ceil(box.width)))
        node?.setAttribute('height', String(lens.offsetHeight))
      }

      if (!placed || prefersReducedMotion()) {
        settle()
      } else if (frame) {
        draw()
      } else if (moved) {
        frame = window.requestAnimationFrame(tick)
      } else {
        settle()
      }
      if (moved) revealActive(box, placed)
    }

    sync()
    // Runs right after React commits and before the browser paints.
    const mutations = new MutationObserver(sync)
    mutations.observe(content, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-state', 'aria-current', 'aria-pressed'],
    })
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(sync)
    resize?.observe(content)
    let live = true
    void document.fonts?.ready.then(() => {
      if (live) sync()
    })

    return () => {
      live = false
      mutations.disconnect()
      resize?.disconnect()
      window.cancelAnimationFrame(frame)
    }
  }, [activeSelector, contentRef, lensBodyRef, lensFilterRef, lensRef, pillRef, scrollerRef])
}
