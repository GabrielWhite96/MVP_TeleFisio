import { describe, expect, it } from 'vitest'
import { glasgowTotal } from '@/entities/clinical-record/model/glasgow'

describe('glasgowTotal', () => {
  it('sums the three criteria between 3 and 15', () => {
    expect(glasgowTotal({ eye: '4', verbal: '5', motor: '6' })).toBe(15)
    expect(glasgowTotal({ eye: '1', verbal: '1', motor: '1' })).toBe(3)
  })

  it('waits until every criterion is selected', () => {
    expect(glasgowTotal({ eye: '4', verbal: '5', motor: '' })).toBeNull()
  })
})
