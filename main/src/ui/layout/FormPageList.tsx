import { type ReactNode } from 'react'
import { joinClasses } from '../../utils/class'

interface FormPageListProps {
  children: ReactNode
  className?: string
}

export function FormPageList({ children, className }: FormPageListProps) {
  return <div className={joinClasses('sform-page-list', className)}>{children}</div>
}
