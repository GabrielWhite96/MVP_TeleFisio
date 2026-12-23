/**
 * Unsaved form values, kept while the app is open.
 *
 * Memory only: these are clinical notes, so they must not stay in the browser storage
 * of a shared computer. Cleared on sign-out.
 */
const drafts = new Map<string, unknown>()

export function readFormDraft<T>(key: string): T | null {
  const draft = drafts.get(key)
  return draft === undefined ? null : (structuredClone(draft) as T)
}

export function saveFormDraft(key: string, value: unknown) {
  drafts.set(key, value)
}

export function deleteFormDraft(key: string) {
  drafts.delete(key)
}

export function clearFormDrafts() {
  drafts.clear()
}
