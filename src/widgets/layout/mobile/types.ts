import type { ComponentType } from 'react'

export interface NavItem {
  label: string
  shortLabel?: string
  href: string
  icon: ComponentType<{ className?: string }>
}

export type TabItem =
  | (NavItem & { kind: 'link' })
  | {
      kind: 'action'
      id: string
      label: string
      shortLabel?: string
      icon: ComponentType<{ className?: string }>
    }
