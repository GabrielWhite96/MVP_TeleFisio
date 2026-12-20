import { isNativeUi } from '@/shared/native'

export function selectItemClass(): string | undefined {
  return isNativeUi() ? 'min-h-11' : undefined
}
