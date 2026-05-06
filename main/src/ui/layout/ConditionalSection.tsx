import { type ReactNode, useEffect, useRef } from 'react'
import { joinClasses } from '../../utils/class'

interface ConditionalSectionProps {
  visible: boolean | (() => boolean)
  children: ReactNode
  className?: string
  // Called when the section transitions from visible to hidden.
  // Use this to clear values from useFormState for fields that are no longer shown.
  onUnmount?: () => void
}

// Mounts only when visible. `useEffect` cleanup fires when it unmounts (visible → hidden).
// callbackRef keeps the latest onUnmount without making it a useEffect dependency,
// so inline arrow functions in the consumer don't fire spuriously on re-renders.
function ConditionalContent({ children, className, onUnmount }: {
  children: ReactNode
  className?: string
  onUnmount?: () => void
}) {
  const callbackRef = useRef(onUnmount)
  callbackRef.current = onUnmount
  useEffect(() => () => { callbackRef.current?.() }, [])
  return <div className={joinClasses('sform-conditional', className)}>{children}</div>
}

export function ConditionalSection({ visible, children, className, onUnmount }: ConditionalSectionProps) {
  const isVisible = typeof visible === 'function' ? visible() : visible
  if (!isVisible) return null
  return <ConditionalContent className={className} onUnmount={onUnmount}>{children}</ConditionalContent>
}