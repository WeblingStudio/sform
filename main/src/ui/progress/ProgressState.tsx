import React from 'react'
import { useFormProgressContext } from '../../context/FormProgressContext'
import { ProgressNode } from './ProgressNode'
import { joinClasses } from '../../utils/class'

interface ProgressStateProps {
  className?: string
}

export function ProgressState({ className }: ProgressStateProps) {
  const ctx = useFormProgressContext()

  if (!ctx || ctx.totalPageCount <= 1) return null

  return (
    <nav aria-label="Form progress" className={joinClasses('sform-progress-state', className)}>
      <ol className="sform-progress-state-list">
        {ctx.pages.map((page, index) => (
          <React.Fragment key={page.id}>
            <li className="sform-progress-state-item">
              <ProgressNode pageIndex={index} />
            </li>
            {index < ctx.pages.length - 1 && (
              <li aria-hidden="true" className="sform-progress-state-connector" />
            )}
          </React.Fragment>
        ))}
      </ol>
    </nav>
  )
}
