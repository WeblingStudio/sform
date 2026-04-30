import React from 'react'
import { useFormProgressContext } from '../../context/FormProgressContext'
import { joinClasses } from '../../utils/class'

interface ProgressBarProps {
  className?: string
}

export function ProgressBar({ className }: ProgressBarProps) {
  const ctx = useFormProgressContext()

  if (!ctx || ctx.totalPageCount <= 1) return null

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(ctx.percentComplete)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Form progress"
      className={joinClasses('sform-progress-bar', className)}
    >
      <div className="sform-progress-bar-fill" style={{ width: `${ctx.percentComplete}%` }} />
    </div>
  )
}
