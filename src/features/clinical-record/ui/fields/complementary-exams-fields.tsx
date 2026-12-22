import { useRef, useState } from 'react'
import { Button } from '@/shared/ui/button'
import { Label, Textarea } from '@/shared/ui/input'
import { pt } from '@/shared/config/i18n/pt'
import { cn } from '@/shared/lib/utils'
import { isNativeUi } from '@/shared/native'
import { NATIVE_TOUCH } from '@/widgets/layout/mobile-physio/mobile-controls'
import type { ComplementaryExamAttachment } from '@/entities/clinical-record/model/assessment-schema'
import {
  getAssessmentAttachmentUrl,
  removeAssessmentAttachmentFile,
  uploadAssessmentAttachment,
} from '@/entities/clinical-record/api/assessment-attachments-api'

interface ComplementaryExamsFieldsProps {
  physiotherapistId: string
  patientId: string
  storageKey: string
  notes: string
  attachments: ComplementaryExamAttachment[]
  onNotesChange: (notes: string) => void
  onAttachmentsChange: (attachments: ComplementaryExamAttachment[]) => void
  readOnly?: boolean
  notesReadOnly?: boolean
}

function isImage(file: ComplementaryExamAttachment): boolean {
  return file.mimeType.startsWith('image/') || /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(file.name)
}

export function ComplementaryExamsFields({
  physiotherapistId,
  patientId,
  storageKey,
  notes,
  attachments,
  onNotesChange,
  onAttachmentsChange,
  readOnly = false,
  notesReadOnly = false,
}: ComplementaryExamsFieldsProps) {
  const native = isNativeUi()
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<{ name: string; url: string } | null>(null)

  const openFile = async (file: ComplementaryExamAttachment, download = false) => {
    setError(null)
    try {
      const url = await getAssessmentAttachmentUrl(file.path, download ? file.name : undefined)
      if (download) {
        const link = document.createElement('a')
        link.href = url
        link.download = file.name
        link.rel = 'noopener'
        link.click()
        return
      }
      const opened = window.open('about:blank', '_blank')
      if (!opened) {
        setError(pt.clinicalRecord.attachmentOpenError)
        return
      }
      opened.opener = null
      opened.location.href = url
    } catch (err) {
      setError(err instanceof Error ? err.message : pt.clinicalRecord.attachmentError)
    }
  }

  const viewFile = async (file: ComplementaryExamAttachment) => {
    if (!isImage(file)) {
      await openFile(file)
      return
    }
    setError(null)
    try {
      const url = await getAssessmentAttachmentUrl(file.path)
      setPreview({ name: file.name, url })
    } catch (err) {
      setError(err instanceof Error ? err.message : pt.clinicalRecord.attachmentError)
    }
  }

  const addFiles = async (files: FileList | null) => {
    if (!files?.length || readOnly) return
    setBusy(true)
    setError(null)
    try {
      const uploaded: ComplementaryExamAttachment[] = []
      for (const file of Array.from(files)) {
        uploaded.push(
          await uploadAssessmentAttachment({
            physiotherapistId,
            patientId,
            storageKey,
            file,
          })
        )
      }
      onAttachmentsChange([...attachments, ...uploaded])
    } catch (err) {
      setError(err instanceof Error ? err.message : pt.clinicalRecord.attachmentError)
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const removeFile = async (file: ComplementaryExamAttachment) => {
    if (readOnly) return
    setBusy(true)
    setError(null)
    try {
      await removeAssessmentAttachmentFile(file.path)
      onAttachmentsChange(attachments.filter((item) => item.id !== file.id))
      if (preview?.name === file.name) setPreview(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : pt.clinicalRecord.attachmentRemoveError)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      {!readOnly && (
        <div className="space-y-1.5">
          <Label htmlFor="assessment-attachments">{pt.clinicalRecord.addAttachments}</Label>
          <input
            ref={inputRef}
            id="assessment-attachments"
            type="file"
            multiple
            accept="image/*,.pdf,.doc,.docx,.txt,application/pdf"
            className="sr-only"
            disabled={busy}
            onChange={(event) => {
              void addFiles(event.target.files)
            }}
          />
          <Button
            type="button"
            variant="outline"
            className={cn('w-full sm:w-auto', native && NATIVE_TOUCH)}
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            {busy ? pt.common.loading : pt.clinicalRecord.chooseAttachments}
          </Button>
        </div>
      )}

      {attachments.length ? (
        <ul className="space-y-2">
          {attachments.map((file) => (
            <li
              key={file.id}
              className="flex flex-col gap-2 rounded-lg border border-[var(--color-border)] p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <p className="min-w-0 truncate text-sm font-medium">{file.name}</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className={cn(native && NATIVE_TOUCH)}
                  onClick={() => void viewFile(file)}
                >
                  {pt.clinicalRecord.viewAttachment}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className={cn(native && NATIVE_TOUCH)}
                  onClick={() => void openFile(file)}
                >
                  {pt.clinicalRecord.openAttachment}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className={cn(native && NATIVE_TOUCH)}
                  onClick={() => void openFile(file, true)}
                >
                  {pt.clinicalRecord.downloadAttachment}
                </Button>
                {!readOnly && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className={cn(native && NATIVE_TOUCH)}
                    disabled={busy}
                    onClick={() => void removeFile(file)}
                  >
                    {pt.clinicalRecord.removeAttachment}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-[var(--color-muted-foreground)]">{pt.clinicalRecord.noAttachments}</p>
      )}

      {preview && (
        <div className="space-y-2 rounded-lg border border-[var(--color-border)] p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium">{preview.name}</p>
            <Button type="button" size="sm" variant="ghost" onClick={() => setPreview(null)}>
              {pt.common.close}
            </Button>
          </div>
          <img src={preview.url} alt={preview.name} className="max-h-72 w-full rounded-md object-contain" />
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="complementary-notes">{pt.clinicalRecord.complementaryNotes}</Label>
        <Textarea
          id="complementary-notes"
          rows={3}
          value={notes}
          readOnly={readOnly || notesReadOnly}
          onChange={(event) => onNotesChange(event.target.value)}
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
}
