export interface FormValues {
  [key: string]: string
}

export interface OptionItem {
  label: string
  value: string
  disabled?: boolean
  // encryptedValue?: string  // reserved: future encryption layer
}

export type ValidationFn = (value: string, formValues: FormValues) => string | null

export interface ValidationEntry {
  label: string
  callback: ValidationFn
}  

export type FormErrorsConfig = Record<string, ValidationEntry[]>
