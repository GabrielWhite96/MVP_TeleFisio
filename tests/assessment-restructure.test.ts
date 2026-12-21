import { describe, expect, it } from 'vitest'
import { emptyAssessmentData } from '@/entities/clinical-record/model/defaults'
import { normalizeAssessmentData } from '@/entities/clinical-record/model/normalize-assessment'
import { ASSESSMENT_SHEETS, getAssessmentSheet } from '@/entities/clinical-record/model/assessment-sheets'
import { summarizeAssessment } from '@/entities/clinical-record/model/summaries'
import { pt } from '@/shared/config/i18n/pt'

describe('assessment restructure', () => {
  it('keeps stored Achados específicos when loading an older evaluation', () => {
    const normalized = normalizeAssessmentData({
      personalData: { fullName: 'Paciente QA Teste', dateOfBirth: '1990-01-15' },
      anamnese: { chiefComplaint: 'Dor', currentIllnessHistory: '', pastMedicalHistory: '', medications: '', previousSurgeries: '' },
      physicalExam: emptyAssessmentData().physicalExam,
      findings: {
        shorteningsDeformities: { yes: true, detail: 'ísquios', items: ['Isquiotibiais'] },
        muscleStrengthLoss: { yes: false, detail: '', items: [] },
        mobilityLoss: { yes: null, detail: '', items: [] },
      },
      therapeuticPlan: { shortTermGoal: 'Andar', longTermGoal: 'Alta' },
    })

    expect(normalized?.findings.shorteningsDeformities).toEqual({
      yes: true,
      detail: 'ísquios',
      items: ['Isquiotibiais'],
    })
    expect(normalized?.personalData.fullName).toBe('Paciente QA Teste')
    expect(normalized?.sheetType).toBe('')
    expect(normalized?.complementaryExams.attachments).toEqual([])
  })

  it('registers neurofunctional blocks without putting them on every sheet type', () => {
    expect(getAssessmentSheet('cardiorespiratory')).toBeNull()
    expect(ASSESSMENT_SHEETS.neurofunctional.blocks.map((block) => block.title)).toEqual([
      'Avaliação Neurológica',
      'Avaliação Respiratória (Se indicada)',
    ])
    expect(emptyAssessmentData().sheetType).toBe('')
  })

  it('keeps leftover free-text notes from the previous neurofunctional sheet', () => {
    const normalized = normalizeAssessmentData({
      personalData: { fullName: 'Paciente QA Teste' },
      anamnese: { chiefComplaint: 'Dor', currentIllnessHistory: '', pastMedicalHistory: '', medications: '', previousSurgeries: '' },
      physicalExam: emptyAssessmentData().physicalExam,
      findings: emptyAssessmentData().findings,
      therapeuticPlan: { shortTermGoal: '', longTermGoal: '' },
      sheetType: 'neurofunctional',
      sheetData: {
        neurofunctional: {
          neurological: { motor: 'Nota neurologica QA' },
          respiratory: { pattern: '', chestExpansion: '', cough: '', sputum: '', notes: '' },
        },
      },
    })
    expect(normalized?.sheetData.neurofunctional?.neurological.motor.legacyNotes).toBe('Nota neurologica QA')
  })

  it('does not put Achados específicos into the saved assessment summary', () => {
    const data = emptyAssessmentData()
    data.anamnese.chiefComplaint = 'Fraqueza'
    data.findings.muscleStrengthLoss = { yes: true, detail: 'quadríceps', items: [] }
    const summary = summarizeAssessment(data)
    expect(summary).toContain('Queixa: Fraqueza')
    expect(summary).not.toContain('Achados')
    expect(summary).not.toContain('Perda de força')
  })

  it('keeps Portuguese evaluation labels without dashes', () => {
    const labels = [
      pt.clinicalRecord.personalData,
      pt.clinicalRecord.complementaryExams,
      pt.clinicalRecord.physicalExam,
      pt.clinicalRecord.therapeuticPlan,
      pt.clinicalRecord.hda,
      pt.clinicalRecord.hpp,
    ]
    expect(labels.join(' ')).not.toMatch(/[\u2013\u2014]/)
  })
})
