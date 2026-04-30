import { useCallback, useMemo, useRef, useState } from 'react'                                                     
import type { FormValues } from '../types'                                                                         
                                                                                                            
export interface FormStateResult {                                                                                 
  // Current field values. Keyed by field id.                                                               
  values: FormValues                                                                                        
  // Update a single field — called automatically by input components when inside a <Form>.                 
  setValue: (fieldId: string, value: unknown) => void                                                       
  // Batch-set values — use to load saved or server-provided form content.                                  
  setValues: (newValues: FormValues) => void                                                                
  // Reset to initial values, or to the provided values if supplied.                                        
  reset: (toValues?: FormValues) => void                                                                    
  // True if any value differs from the initial values captured at mount.                                          
  isDirty: boolean                                                                                          
}                                                                                                                  
                                                                                                            
export function useFormState(initialValues: FormValues = {}): FormStateResult {                             
  // Capture initial values at mount so isDirty comparison is stable regardless                             
  // of whether the consumer passes an inline object literal each render.                                   
  const initialRef = useRef<FormValues>(initialValues)                                                      
                                                                                                            
  const [values, setValuesState] = useState<FormValues>(initialValues)                                      
                                                                                                            
  const setValue = useCallback((fieldId: string, value: unknown) => {                                       
    setValuesState((prev) => ({ ...prev, [fieldId]: value }))                                               
  }, [])                                                                                                    
                                                                                                            
  const setValues = useCallback((newValues: FormValues) => {                                                
    setValuesState((prev) => ({ ...prev, ...newValues }))                                                   
  }, [])                                                                                                    
                                                                                                            
  const reset = useCallback((toValues?: FormValues) => {                                                    
    setValuesState(toValues ?? initialRef.current)                                                          
  }, [])                                                                                                    
                                                                                                            
  const isDirty = useMemo(() => {                                                                           
    const init = initialRef.current                                                                         
    const allKeys = new Set([...Object.keys(values), ...Object.keys(init)])                                 
    return [...allKeys].some((key) => values[key] !== init[key])                                            
  }, [values])                                                                                              
                                                                                                            
  return useMemo(                                                                                           
    () => ({ values, setValue, setValues, reset, isDirty }),                                                
    [values, setValue, setValues, reset, isDirty]                                                           
  )                                                                                                         
} 