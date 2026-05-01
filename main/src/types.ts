export interface FormValues {
  [key: string]: unknown
}

export interface OptionItem extends React.HTMLAttributes<HTMLOptionElement> {
  label: string
  value: string
  disabled?: boolean
  // encryptedValue?: string  // reserved: future encryption layer
}

export type ValidationFn = (value: unknown, formValues: FormValues) => string | null

export interface ValidationEntry {
  label: string
  validate: ValidationFn
}  

export type FormErrorsConfig = Readonly<Record<string, ValidationEntry[]>>

export interface PageConfig {
  id: string
  label: string
}
