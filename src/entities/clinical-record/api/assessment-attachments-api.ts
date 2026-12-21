import { supabase } from '@/shared/api/supabase'
import type { ComplementaryExamAttachment } from '../model/assessment-schema'

export const ASSESSMENT_ATTACHMENTS_BUCKET = 'clinical-record-attachments'
export const ASSESSMENT_ATTACHMENT_MAX_BYTES = 15 * 1024 * 1024

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
])

function sanitizeFileName(name: string): string {
  return name.replace(/[^\w.\-()\s]+/g, '_').slice(0, 120) || 'arquivo'
}

export function isAllowedAssessmentFile(file: File): boolean {
  if (file.size > ASSESSMENT_ATTACHMENT_MAX_BYTES) return false
  if (ALLOWED_MIME.has(file.type)) return true
  return /\.(jpe?g|png|webp|gif|heic|heif|pdf|docx?|txt)$/i.test(file.name)
}

export function assessmentAttachmentPath(input: {
  physiotherapistId: string
  patientId: string
  storageKey: string
  fileId: string
  fileName: string
}): string {
  return `${input.physiotherapistId}/${input.patientId}/${input.storageKey}/${input.fileId}-${sanitizeFileName(input.fileName)}`
}

export async function uploadAssessmentAttachment(input: {
  physiotherapistId: string
  patientId: string
  storageKey: string
  file: File
}): Promise<ComplementaryExamAttachment> {
  if (!isAllowedAssessmentFile(input.file)) {
    throw new Error('Envie fotos, PDF ou documentos de até 15 MB.')
  }
  const fileId = crypto.randomUUID()
  const path = assessmentAttachmentPath({
    physiotherapistId: input.physiotherapistId,
    patientId: input.patientId,
    storageKey: input.storageKey,
    fileId,
    fileName: input.file.name,
  })
  const { error } = await supabase.storage.from(ASSESSMENT_ATTACHMENTS_BUCKET).upload(path, input.file, {
    cacheControl: '3600',
    upsert: false,
    contentType: input.file.type || undefined,
  })
  if (error) throw error
  return {
    id: fileId,
    name: input.file.name,
    path,
    mimeType: input.file.type,
    size: input.file.size,
  }
}

export async function removeAssessmentAttachmentFile(path: string): Promise<void> {
  const { error } = await supabase.storage.from(ASSESSMENT_ATTACHMENTS_BUCKET).remove([path])
  if (error) throw error
}

export async function getAssessmentAttachmentUrl(path: string, downloadName?: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(ASSESSMENT_ATTACHMENTS_BUCKET)
    .createSignedUrl(path, 60 * 10, downloadName ? { download: downloadName } : undefined)
  if (error) throw error
  if (!data?.signedUrl) throw new Error('Não foi possível abrir o arquivo.')
  return data.signedUrl
}
