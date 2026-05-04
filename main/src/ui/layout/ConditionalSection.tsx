import { type ReactNode } from 'react'
import { joinClasses } from '../../utils/class'

interface ConditionalSectionProps {
  visible: boolean | (() => boolean)
  children: ReactNode
  className?: string
}

export function ConditionalSection({ visible, children, className }: ConditionalSectionProps) {
  const isVisible = typeof visible === 'function' ? visible() : visible
  if (!isVisible) return null

  return <div className={joinClasses('sform-conditional', className)}>{children}</div>
}
