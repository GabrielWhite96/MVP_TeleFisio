import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { bezelProfile, buildLensMap } from '@/shared/ui/liquid-glass/lens-map'
import { createFollower, stepFollower } from '@/shared/ui/liquid-glass/use-gliding-indicator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { AssessmentSectionMap } from '@/features/clinical-record/ui/fields/assessment-section-map'

describe('lens map', () => {
  const map = buildLensMap({ width: 121, height: 41, radius: 20, bezel: 14, depth: 10 })
  const pixel = (x: number, y: number) => {
    const offset = (y * map.width + x) * 4
    return [map.data[offset], map.data[offset + 1]]
  }

  it('leaves the flat middle untouched', () => {
    expect(pixel(60, 20)).toEqual([128, 128])
  })

  it('pulls the rim inward from every side', () => {
    expect(pixel(2, 20)[0]).toBeGreaterThan(140)
    expect(pixel(118, 20)[0]).toBeLessThan(116)
    expect(pixel(60, 2)[1]).toBeGreaterThan(140)
    expect(pixel(60, 38)[1]).toBeLessThan(116)
  })

  it('mirrors both axes', () => {
    for (const [x, y] of [[3, 20], [8, 6], [30, 2]]) {
      const [r, g] = pixel(x, y)
      const [mr, mg] = pixel(120 - x, 40 - y)
      expect(Math.abs(r - 128 + (mr - 128))).toBeLessThanOrEqual(1)
      expect(Math.abs(g - 128 + (mg - 128))).toBeLessThanOrEqual(1)
    }
  })

  it('bends more at the edge than near the flat pane', () => {
    const profile = bezelProfile(14, 10)
    expect(profile[4]).toBeGreaterThan(profile[60])
    expect(profile[60]).toBeGreaterThan(profile[126])
  })
})

describe('gliding indicator', () => {
  const travel = (follower: ReturnType<typeof createFollower>, target: number, frames: number, elapsed = 1 / 60) =>
    Array.from({ length: frames }, () => {
      const before = follower.position
      stepFollower(follower, target, elapsed)
      return follower.position - before
    })

  it('speeds up, slows down and never passes the target', () => {
    const follower = createFollower(0)
    const steps = travel(follower, 900, 90)
    const fastest = steps.indexOf(Math.max(...steps))
    expect(fastest).toBeGreaterThan(4)
    expect(fastest).toBeLessThan(40)
    expect(steps[0]).toBeLessThan(steps[fastest] / 5)
    expect(steps.every((step) => step >= 0)).toBe(true)
    expect(follower.position).toBeCloseTo(900, 0)
    expect(follower.position).toBeLessThanOrEqual(900)
  })

  it('does not jump ahead after a frozen frame', () => {
    const follower = createFollower(0)
    travel(follower, 900, 15)
    const [normal] = travel({ ...follower }, 900, 1)
    const [afterFreeze] = travel({ ...follower }, 900, 1, 2)
    expect(afterFreeze).toBeLessThan(normal * 2)
  })

  it('keeps its speed when the target changes on the way', () => {
    const follower = createFollower(0)
    const last = travel(follower, 900, 15).at(-1)!
    const [first] = travel(follower, 0, 1)
    expect(Math.abs(first - last)).toBeLessThan(last * 0.5)
    expect(first).toBeGreaterThan(0)
  })
})

describe('Tabs on the glass bar', () => {
  function renderTabs() {
    return render(
      <Tabs defaultValue="a">
        <TabsList variant="glass">
          <TabsTrigger value="a">Resumo</TabsTrigger>
          <TabsTrigger value="b">Prontuário</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Painel A</TabsContent>
        <TabsContent value="b">Painel B</TabsContent>
      </Tabs>
    )
  }

  it('keeps tab roles, and changes panel by click and by keyboard', async () => {
    const user = userEvent.setup()
    renderTabs()
    expect(screen.getByRole('tablist').querySelectorAll('[role="tab"]')).toHaveLength(2)

    await user.click(screen.getByRole('tab', { name: 'Prontuário' }))
    expect(screen.getByText('Painel B')).toBeInTheDocument()

    await user.keyboard('{ArrowLeft}')
    expect(screen.getByRole('tab', { name: 'Resumo' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('Painel A')).toBeInTheDocument()
  })

  it('hides a panel that stays mounted behind another tab', () => {
    const { container } = render(
      <Tabs value="b">
        <TabsContent value="a" forceMount>Painel A</TabsContent>
        <TabsContent value="b">Painel B</TabsContent>
      </Tabs>
    )
    const kept = container.querySelector('[data-state="inactive"]')
    expect(kept).toHaveTextContent('Painel A')
    expect(kept?.className).toContain('data-[state=inactive]:hidden')
  })

  it('hides the decorative layers from assistive technology', () => {
    const { container } = renderTabs()
    for (const selector of ['.lg-pill', '.lg-lens', '.lg-material', '.lg-rim']) {
      expect(container.querySelector(selector)).toHaveAttribute('aria-hidden', 'true')
    }
  })
})

describe('AssessmentSectionMap', () => {
  const items = [
    { id: 'one', title: 'Identificação' },
    { id: 'two', title: 'Anamnese' },
    { id: 'three', title: 'Plano' },
  ]

  afterEach(() => vi.restoreAllMocks())

  function renderPage() {
    const onSelect = vi.fn()
    const tops: Record<string, number> = { one: 100, two: 600, three: 1200 }
    const view = render(
      <div className="app-main">
        <AssessmentSectionMap items={items} onSelect={onSelect} />
        {items.map((item) => (
          <div key={item.id} id={item.id} />
        ))}
      </div>
    )
    const scroller = view.container.querySelector<HTMLElement>('.app-main')!
    Object.defineProperties(scroller, {
      scrollHeight: { value: 3000 },
      clientHeight: { value: 800 },
    })
    for (const item of items) {
      const node = document.getElementById(item.id)!
      node.getBoundingClientRect = () => ({ top: tops[item.id] }) as DOMRect
    }
    return { onSelect, scroller, tops }
  }

  const current = (name: string) => screen.getByRole('button', { name }).getAttribute('aria-current')

  it('marks the chosen block and ignores the blocks passed on the way', async () => {
    const { onSelect, scroller, tops } = renderPage()
    expect(current('Identificação')).toBe('location')

    fireEvent.click(screen.getByRole('button', { name: 'Plano' }))
    expect(onSelect).toHaveBeenCalledWith('three')
    expect(current('Plano')).toBe('location')

    tops.two = 0
    fireEvent.scroll(scroller)
    await new Promise((resolve) => setTimeout(resolve, 60))
    expect(current('Plano')).toBe('location')
  })

  it('follows the page after the scroll ends', async () => {
    const { scroller, tops } = renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Plano' }))
    fireEvent(scroller, new Event('scrollend'))

    tops.two = 0
    fireEvent.scroll(scroller)
    await waitFor(() => expect(current('Anamnese')).toBe('location'))
    expect(current('Plano')).toBeNull()
  })
})
