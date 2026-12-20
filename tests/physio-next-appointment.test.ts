import { describe, expect, it } from 'vitest'
import { pickNextPhysioAppointment } from '@/pages/physio/physio-pages'

describe('pickNextPhysioAppointment', () => {
  it('picks the earliest future scheduled or confirmed slot', () => {
    const next = pickNextPhysioAppointment([
      {
        id: 'past-confirmed',
        status: 'confirmed',
        scheduled_at: '2020-01-01T10:00:00.000Z',
      },
      {
        id: 'completed-future',
        status: 'completed',
        scheduled_at: '2030-06-15T09:00:00.000Z',
      },
      {
        id: 'later-scheduled',
        status: 'scheduled',
        scheduled_at: '2030-06-15T16:00:00.000Z',
      },
      {
        id: 'next-confirmed',
        status: 'confirmed',
        scheduled_at: '2030-06-15T11:00:00.000Z',
      },
      {
        id: 'cancelled-future',
        status: 'cancelled',
        scheduled_at: '2030-06-15T08:00:00.000Z',
      },
      {
        id: 'no-show-future',
        status: 'no_show',
        scheduled_at: '2030-06-15T07:00:00.000Z',
      },
    ])

    expect(next?.id).toBe('next-confirmed')
  })

  it('returns null when every slot is past, completed, cancelled, or a no-show', () => {
    expect(
      pickNextPhysioAppointment([
        { id: 'done', status: 'completed', scheduled_at: '2030-06-15T11:00:00.000Z' },
        { id: 'missed', status: 'no_show', scheduled_at: '2030-06-15T12:00:00.000Z' },
        { id: 'old', status: 'scheduled', scheduled_at: '2020-01-01T10:00:00.000Z' },
      ]),
    ).toBeNull()
  })
})
