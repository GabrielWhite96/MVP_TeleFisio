import { describe, expect, it } from 'vitest'
import { notificationHref } from '@/features/notifications/ui/notification-inbox'
import { ROUTES } from '@/shared/config/routes'

describe('notificationHref', () => {
  it('opens the physiotherapist appointment when metadata has appointment_id', () => {
    expect(notificationHref('physiotherapist', { appointment_id: 'appt-1' })).toBe(
      ROUTES.physio.appointment('appt-1'),
    )
  })

  it('opens the patient hub for an evaluation reminder with patient_id', () => {
    expect(
      notificationHref('physiotherapist', { patient_id: 'pat-9', clinical_record_id: 'cr-1' }),
    ).toBe(ROUTES.physio.patient('pat-9'))
  })

  it('keeps patient reminders on the appointment, without using patient_id', () => {
    expect(notificationHref('patient', { patient_id: 'pat-9' })).toBeNull()
    expect(notificationHref('patient', { appointment_id: 'appt-2' })).toBe(
      ROUTES.patient.appointment('appt-2'),
    )
  })
})
