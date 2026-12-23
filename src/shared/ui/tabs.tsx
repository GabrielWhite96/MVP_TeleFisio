import * as React from 'react'
import * as TabsPrimitive from '@radix-ui/react-tabs'
import { cn } from '@/shared/lib/utils'
import { GlassBar, type GlassBarVariant } from '@/shared/ui/liquid-glass'

export const Tabs = TabsPrimitive.Root

export const TabsList = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List> & { variant?: GlassBarVariant }
>(({ className, variant, ...props }, ref) => (
  <GlassBar variant={variant} activeSelector="[role='tab'][data-state='active']" className={className}>
    <TabsPrimitive.List ref={ref} className="lg-options" {...props} />
  </GlassBar>
))
TabsList.displayName = TabsPrimitive.List.displayName

export const TabsTrigger = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn('lg-item', className)}
    {...props}
  />
))
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName

export const TabsContent = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content ref={ref} className={cn('tab-panel mt-2 focus-visible:outline-none data-[state=inactive]:hidden', className)} {...props} />
))
TabsContent.displayName = TabsPrimitive.Content.displayName
