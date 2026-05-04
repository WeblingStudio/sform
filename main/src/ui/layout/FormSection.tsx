import { type ReactNode } from 'react'
import { joinClasses } from '../../utils/class'

const HEADING_TAG = { 2: 'h2', 3: 'h3', 4: 'h4' } as const

interface FormSectionProps {
  heading?: string
  description?: string
  headingLevel?: 2 | 3 | 4
  children: ReactNode
  className?: string
}

export function FormSection({ heading, description, headingLevel = 2, children, className }: FormSectionProps) {
  const HeadingTag = HEADING_TAG[headingLevel]

  return (
    <section className={joinClasses('sform-section', className)}>
      {heading && <HeadingTag className="sform-section-heading">{heading}</HeadingTag>}
      {description && <p className="sform-section-description">{description}</p>}
      {children}
    </section>
  )
}
