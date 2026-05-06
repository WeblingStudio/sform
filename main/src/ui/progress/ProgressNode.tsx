import React from 'react'
import { useFormProgressContext } from '../../context/FormProgressContext'
import { joinClasses } from '../../utils/class'

interface ProgressNodeProps {
  pageIndex: number
  className?: string
}

export function ProgressNode({ pageIndex, className }: ProgressNodeProps) {
  const ctx = useFormProgressContext()

  if (!ctx || ctx.totalPageCount <= 1) return null

  const page = ctx.pages[pageIndex]
  if (!page) return null

  const isActive = pageIndex === ctx.currentPageIndex
  const isVisited = pageIndex < ctx.currentPageIndex
  const isReachable = ctx.allowForwardNavigation || pageIndex <= ctx.furthestPageIndex

  return (
    <div
      className={joinClasses(
        'sform-progress-node',
        isActive && 'sform-progress-node--active',
        isVisited && 'sform-progress-node--visited',
        isReachable && 'sform-progress-node--reachable',
        className
      )}
      aria-current={isActive ? 'step' : undefined}
    >
      <button
        type="button"
        className="sform-progress-node-indicator"
        onClick={() => { if (isReachable) ctx.goToPage(pageIndex) }}
        disabled={!isReachable}
        aria-label={page.label}
      >
        {isVisited ? '✓' : isActive ? '-' : pageIndex + 1}
      </button>
      <span className="sform-progress-node-label" aria-hidden="true">{page.label}</span>
    </div>
  )
}
