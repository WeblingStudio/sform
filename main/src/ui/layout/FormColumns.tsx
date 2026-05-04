import { type ReactNode } from 'react'
import { joinClasses } from '../../utils/class'

interface FormColumnsProps {
  columns?: 2 | 3 | 4
  children: ReactNode
  className?: string
}

export function FormColumns({ columns = 2, children, className }: FormColumnsProps) {
  return (
    <div className={joinClasses('sform-columns', `sform-columns--${columns}`, className)}>
      {children}
    </div>
  )
}
