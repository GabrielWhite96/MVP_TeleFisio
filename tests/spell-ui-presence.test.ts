import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import path from 'node:path'

describe('Spell UI bootstrap', () => {
  it('documents installed Spell components', () => {
    const readme = path.resolve('src/shared/ui/spell/README.md')
    expect(existsSync(readme)).toBe(true)
  })
})
