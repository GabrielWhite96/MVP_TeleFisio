/**
 * Displacement maps for the liquid glass rim.
 *
 * The glass is a flat pane with a rounded bezel. A vertical ray hits the bezel,
 * bends by Snell's law and lands closer to the middle of the pane, which is what
 * makes the edge look thick. Red carries the horizontal shift, green the vertical
 * one, and 128 means "sample the pixel right behind".
 */

export interface LensSpec {
  width: number
  height: number
  radius: number
  /** Width of the curved rim, in px. */
  bezel: number
  /** How deep the glass is. Deeper glass bends the backdrop further. */
  depth: number
  /** 0.08 makes the content behind the middle of the lens 8% larger. */
  magnify?: number
}

export interface LensMap {
  width: number
  height: number
  data: Uint8ClampedArray
  /** Value for `feDisplacementMap`'s `scale`. */
  scale: number
}

const GLASS_INDEX = 1.5
const PROFILE_SAMPLES = 128

/** Convex squircle, the profile Apple uses for its corners. */
function surfaceHeight(t: number) {
  return Math.pow(1 - Math.pow(1 - t, 4), 1 / 4)
}

/** Inward shift in px for each distance from the edge, from 0 (rim) to 1 (flat pane). */
export function bezelProfile(bezel: number, depth: number): number[] {
  const step = 0.001
  return Array.from({ length: PROFILE_SAMPLES }, (_, index) => {
    const t = Math.min(1 - step, Math.max(step, index / (PROFILE_SAMPLES - 1)))
    const slope = ((surfaceHeight(t + step) - surfaceHeight(t - step)) / (2 * step)) * (depth / bezel)
    const incoming = Math.atan(slope)
    const refracted = Math.asin(Math.sin(incoming) / GLASS_INDEX)
    return Math.tan(incoming - refracted) * depth * surfaceHeight(t)
  })
}

export function buildLensMap(spec: LensSpec): LensMap {
  const width = Math.max(1, Math.round(spec.width))
  const height = Math.max(1, Math.round(spec.height))
  const radius = Math.min(spec.radius, width / 2, height / 2)
  const bezel = Math.max(1, Math.min(spec.bezel, width / 2, height / 2))
  const pull = spec.magnify ? spec.magnify / (1 + spec.magnify) : 0
  const profile = bezelProfile(bezel, spec.depth)

  const columns = Math.ceil(width / 2)
  const rows = Math.ceil(height / 2)
  const shiftX = new Float32Array(columns * rows)
  const shiftY = new Float32Array(columns * rows)
  let peak = 0

  // The pane is symmetric, so only the top-left quarter is computed.
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < columns; x += 1) {
      const px = x + 0.5
      const py = y + 0.5
      const cornerX = Math.max(0, radius - px)
      const cornerY = Math.max(0, radius - py)
      let distance: number
      let normalX: number
      let normalY: number
      if (cornerX > 0 && cornerY > 0) {
        const length = Math.hypot(cornerX, cornerY)
        distance = radius - length
        normalX = cornerX / length
        normalY = cornerY / length
      } else if (px < py) {
        distance = px
        normalX = 1
        normalY = 0
      } else {
        distance = py
        normalX = 0
        normalY = 1
      }
      const t = Math.max(0, distance) / bezel
      const bend = t >= 1 ? 0 : profile[Math.round(t * (PROFILE_SAMPLES - 1))]
      const index = y * columns + x
      shiftX[index] = normalX * bend + (width / 2 - px) * pull
      shiftY[index] = normalY * bend + (height / 2 - py) * pull
      peak = Math.max(peak, Math.abs(shiftX[index]), Math.abs(shiftY[index]))
    }
  }

  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    const mirrorY = y >= rows
    const row = mirrorY ? height - 1 - y : y
    for (let x = 0; x < width; x += 1) {
      const mirrorX = x >= columns
      const index = row * columns + (mirrorX ? width - 1 - x : x)
      const dx = peak ? shiftX[index] / peak : 0
      const dy = peak ? shiftY[index] / peak : 0
      const offset = (y * width + x) * 4
      data[offset] = 128 + (mirrorX ? -dx : dx) * 127
      data[offset + 1] = 128 + (mirrorY ? -dy : dy) * 127
      data[offset + 2] = 128
      data[offset + 3] = 255
    }
  }

  return { width, height, data, scale: peak * 2 }
}

const cache = new Map<string, { href: string; scale: number }>()
const CACHE_LIMIT = 24

/**
 * Same map as an image the SVG filter can read. Returns null where canvas is missing.
 * Drawn at the screen density, or letters under the rim come out jagged.
 */
export function lensMapImage(spec: LensSpec): { href: string; scale: number } | null {
  const key = [spec.width, spec.height, spec.radius, spec.bezel, spec.depth, spec.magnify ?? 0].join('|')
  const cached = cache.get(key)
  if (cached) return cached
  const density = Math.min(2, Math.max(1, window.devicePixelRatio || 1))
  const map = buildLensMap({
    ...spec,
    width: spec.width * density,
    height: spec.height * density,
    radius: spec.radius * density,
    bezel: spec.bezel * density,
    depth: spec.depth * density,
  })
  const canvas = document.createElement('canvas')
  canvas.width = map.width
  canvas.height = map.height
  const context = canvas.getContext('2d')
  if (!context) return null
  const image = context.createImageData(map.width, map.height)
  image.data.set(map.data)
  context.putImageData(image, 0, 0)
  const result = { href: canvas.toDataURL('image/png'), scale: map.scale / density }
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value as string)
  cache.set(key, result)
  return result
}
