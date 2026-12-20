import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { isNativeUi } from '@/shared/native'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { RichButton } from '@/shared/ui/spell/rich-button'

/**
 * Web keeps the titled card. Native drops the card header because the shell top bar
 * and the page heading already name the screen.
 */
export function FormSurface({
  title,
  children,
  className,
}: {
  title: string
  children: ReactNode
  className?: string
}) {
  if (isNativeUi()) {
    return <div className={cn('rounded-[1.35rem] bg-[var(--color-card)] p-4', className)}>{children}</div>
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className={className}>{children}</CardContent>
    </Card>
  )
}

export function FormSubmitButton({
  className,
  children,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color'>) {
  if (isNativeUi()) {
    return (
      <RichButton
        color="teal"
        size="lg"
        className={cn('h-12 min-h-[var(--mp-hit,2.75rem)] w-full touch-manipulation rounded-2xl text-base', className)}
        {...props}
      >
        {children}
      </RichButton>
    )
  }
  return (
    <Button className={className} {...props}>
      {children}
    </Button>
  )
}

export function FormError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="text-sm text-[var(--color-destructive)]">
      {children}
    </p>
  )
}
