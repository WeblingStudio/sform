import { useCallback, useMemo, useRef, useState } from 'react'
import type { FormValues } from '../types'

export interface FormStateResult<T> {
  // Current field values. Keyed by field id.
  values: T
  // Update a single field — called automatically by input components when inside a <Form>.
  setValue: (fieldId: string, value: unknown) => void
  // Batch-set values — use to load saved or server-provided form content.
  setValues: (newValues: T) => void
  // Reset to initial values, or to the provided values if supplied.
  reset: (toValues?: T) => void
  // True if any value differs from the initial values captured at mount.
  isDirty: boolean
  // Commit the current values as the new baseline, resetting the dirty state.
  commit: (newBaseline: T) => void
  // Returns the current committed baseline synchronously. Used by useSecureSubmit
  // to distinguish pre-loaded field values from values filled without user interaction.
  getBaselineValues: () => T
  // Increments each time reset() is called. Watched by <Form> to clear validation
  // errors and hasSubmitted state in sync with value resets.
  resetVersion: number
}

export function useFormState<T extends FormValues>(initialValues: T = {} as T): FormStateResult<T> {
  // Capture initial values at mount so isDirty comparison is stable regardless
  // of whether the consumer passes an inline object literal each render.
  const initialRef = useRef<T>(initialValues)

  const [values, setValuesState] = useState<T>(initialValues)
  const [resetVersion, setResetVersion] = useState(0)

  const setValue = useCallback((fieldId: string, value: unknown) => {
    setValuesState((prev) => ({ ...prev, [fieldId]: value }))
  }, [])

  const setValues = useCallback((newValues: T) => {
    setValuesState((prev) => ({ ...prev, ...newValues }))
  }, [])

  const reset = useCallback((toValues?: T) => {
    setValuesState(toValues ?? initialRef.current)
    setResetVersion((v) => v + 1)
  }, [])

  const commit = useCallback((newBaseline: T) => {
    initialRef.current = newBaseline
    setValuesState({ ...newBaseline })
  }, [])

  const getBaselineValues = useCallback((): T => initialRef.current, [])

  const isDirty = useMemo(() => {
    const init = initialRef.current
    const allKeys = new Set([...Object.keys(values as T), ...Object.keys(init)])
    return [...allKeys].some((key) => values[key] !== init[key])
  }, [values])

  return useMemo(
    () => ({ values, setValue, setValues, reset, commit, getBaselineValues, isDirty, resetVersion }),
    [values, setValue, setValues, reset, commit, getBaselineValues, isDirty, resetVersion]
  )
}