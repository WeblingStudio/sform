// Hooks — public API
export { useFormState } from './hooks/useFormState'
export type { FormStateResult } from './hooks/useFormState'

// Form shell
export { Form } from './ui/control/Form'
export type { FormSubmitSecurity } from './ui/control/Form'

// Inputs
export { TextInput } from './ui/control/TextInput'
export { PasswordInput } from './ui/control/PasswordInput'
export { CheckboxInput } from './ui/control/CheckboxInput'
export { DateInput } from './ui/control/DateInput'
export { CurrencyInput } from './ui/control/CurrencyInput'
export { SelectInput } from './ui/control/SelectInput'
export { RadioInput } from './ui/control/RadioInput'
export { AddressInput } from './ui/control/AddressInput'
export { Button } from './ui/control/Button'
export { Honeypot } from './ui/control/Honeypot'

// Errors
export { ErrorList } from './ui/errors/ErrorList'
export { InlineError } from './ui/errors/InlineError'
export { ErrorRefLink } from './ui/errors/ErrorRefLink'
export type { FieldErrorEntry } from './ui/errors/ErrorList'

// Progress
export { ProgressBar } from './ui/progress/ProgressBar'
export { ProgressNode } from './ui/progress/ProgressNode'
export { ProgressState } from './ui/progress/ProgressState'

// Layout
export { FormPage } from './ui/layout/FormPage'
export { FormPageList } from './ui/layout/FormPageList'
export type { FormPageListItemProps, PageProgressState } from './ui/layout/FormPageList'
export { PageNavButton } from './ui/layout/PageNavButton'
export { FormSection } from './ui/layout/FormSection'
export { FormColumns } from './ui/layout/FormColumns'
export { ConditionalSection } from './ui/layout/ConditionalSection'
export { NestedForm } from './ui/layout/NestedForm'
export type { NestedItemBase } from './ui/layout/NestedForm'

// Validation utilities
export { oneOf, subsetOf, requireAtLeastOne, requiredField } from './utils/validation'

// Date utilities
export { toISODateString, parseDateValue, isInDateRange } from './utils/date'
export type { DateValues } from './utils/date'

// Currency utilities
export type { CurrencyValues } from './utils/currency'

// Types
export type { FormValues, OptionItem, ValidationFn, ValidationEntry, FormErrorsConfig, PageConfig } from './types'
export type { InlineMode } from './context/FormErrorsContext'
export type { FieldAuditEntry } from './context/UserActionsContext'
export { useUserActionsContext } from './context/UserActionsContext'
export { useFormProgressContext } from './context/FormProgressContext'
export type { FormProgressContextValue } from './context/FormProgressContext'
