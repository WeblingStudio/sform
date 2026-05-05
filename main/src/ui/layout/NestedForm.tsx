import { type ReactNode, useCallback, useEffect, useMemo, useRef } from 'react'
import { FormErrorsProvider, useFormErrorsContext, type FormErrorsContextValue } from '../../context/FormErrorsContext'
import { useFormValidation, type FormValidationResult } from '../../hooks/useFormValidation'
import type { FormErrorsConfig, FormValues, ValidationEntry } from '../../types'
import { joinClasses } from '../../utils/class'

/*
 * CSS classes (consumer-provided — no stylesheet in this package):
 *
 * sform-nested                  root wrapper
 * sform-nested--horizontal      layout modifier
 * sform-nested--vertical        layout modifier
 * sform-nested-list             item container (stacked rows or scrollable strip)
 * sform-nested-item             one row (horizontal layout)
 * sform-nested-card             one card (vertical layout)
 * sform-nested-card--add        dashed add-trigger card (vertical layout, shown when under maxItems)
 * sform-nested-card-heading     item label inside a card (e.g. "Driver 1")
 * sform-nested-actions          remove button wrapper per item
 * sform-nested-remove           remove <button>
 * sform-nested-add              add <button> wrapper (horizontal layout)
 * sform-nested-empty            empty state paragraph
 */

export type NestedItemBase = { id: string }

interface NestedFormProps<T extends NestedItemBase> {
  /** Key in `FormValues` where the `T[]` array is stored. */
  id: string
  /** Template for new items. `id` is auto-generated via `crypto.randomUUID()`. */
  defaultItem: Omit<T, 'id'>
  /** Render prop called once per item. Child sform inputs wire into state automatically. */
  children: (item: T, index: number) => ReactNode
  layout?: 'horizontal' | 'vertical'
  /** Maximum number of items. Add button is disabled once reached. Default: 10. */
  maxItems?: number
  /** Resolves the display label for each item. `'Driver'` → `'Driver 1'`. Default: `'Item'`. */
  itemLabel?: string | ((index: number) => string)
  /** Add button text. Default: `'Add'`. */
  addLabel?: string
  /** Validation rules for each item's fields, keyed by field id (no index prefix). */
  errorsConfig?: FormErrorsConfig
  className?: string
}

// ─── NestedFormItemProvider (internal) ───────────────────────────────────────
//
// Wraps one item's render-prop output in a scoped FormErrorsContext that:
//   - exposes the item's own fields as formValues
//   - translates setFormValue to update the item in the parent array
//   - maps index-prefixed error keys back to flat field ids for child inputs

interface NestedFormItemProviderProps {
  item: Record<string, unknown>
  itemId: string
  index: number
  parentCtx: FormErrorsContextValue | null
  sharedValidation: FormValidationResult
  itemErrorsConfig: FormErrorsConfig | undefined
  onItemChange: (itemId: string, fieldId: string, value: unknown) => void
  children: ReactNode
}

function NestedFormItemProvider({
  item,
  itemId,
  index,
  parentCtx,
  sharedValidation,
  itemErrorsConfig,
  onItemChange,
  children,
}: NestedFormItemProviderProps) {
  // Use item.id (UUID) as the prefix. Stable across re-indexes when siblings are removed.
  const prefix = `${itemId}.`
  const itemValues = item as FormValues

  const scopedCtx = useMemo<FormErrorsContextValue>(() => {
    const prefixedEntries = Object.entries(sharedValidation.errors).filter(([k]) =>
      k.startsWith(prefix)
    )

    const errors = Object.fromEntries(
      prefixedEntries.map(([k, v]) => [k.slice(prefix.length), v ?? null])
    ) as Record<string, import('../../hooks/useFormValidation').FieldError | null>

    return {
      formValues: itemValues,
      setFormValue: (fieldId, value) => onItemChange(itemId, fieldId, value),

      inlineMode: parentCtx?.inlineMode ?? 'blur',
      hasSubmitted: parentCtx?.hasSubmitted ?? false,

      errors,
      hasErrors: prefixedEntries.some(([, v]) => v !== null),

      validate: (fieldId, value, fv) =>
        sharedValidation.validate(`${prefix}${fieldId}`, value, fv ?? itemValues),

      validateAll: (_fv) => {
        if (!itemErrorsConfig) return true
        let clean = true
        for (const fieldId of Object.keys(itemErrorsConfig)) {
          const result = sharedValidation.validate(
            `${prefix}${fieldId}`,
            itemValues[fieldId] ?? '',
            itemValues
          )
          if (result !== null) clean = false
        }
        return clean
      },

      clearError: (fieldId) => sharedValidation.clearError(`${prefix}${fieldId}`),

      clearAll: () => {
        for (const key of Object.keys(sharedValidation.errors).filter((k) => k.startsWith(prefix))) {
          sharedValidation.clearError(key)
        }
      },

      getInlineError: (fieldId) => sharedValidation.getInlineError(`${prefix}${fieldId}`),

      getErrorEntries: () =>
        sharedValidation
          .getErrorEntries()
          .filter((e) => e.fieldId.startsWith(prefix))
          .map((e) => ({ ...e, fieldId: e.fieldId.slice(prefix.length) })),

      //TODO: if we wanted to support dynamic fields (e.g. arrays inside each item),
      // we'd need to implement register/deregister that adds/removes rules from
      mergedConfig: itemErrorsConfig ?? {},
      registerDynamicField: () => {},
      deregisterDynamicField: () => {},
    }
  }, [item, itemId, index, prefix, parentCtx?.inlineMode, parentCtx?.hasSubmitted, sharedValidation, itemErrorsConfig, onItemChange, itemValues])

  return <FormErrorsProvider value={scopedCtx}>{children}</FormErrorsProvider>
}

// ─── NestedForm ───────────────────────────────────────────────────────────────

export function NestedForm<T extends NestedItemBase>({
  id,
  defaultItem,
  children,
  layout = 'horizontal',
  maxItems = 10,
  itemLabel,
  addLabel = 'Add',
  errorsConfig,
  className,
}: NestedFormProps<T>) {
  const parentCtx = useFormErrorsContext()
  const items = ((parentCtx?.formValues[id] as T[] | undefined) ?? []) as T[]

  // Stable refs so mutation callbacks don't recreate on every field-change render.
  const itemsRef = useRef<T[]>(items)
  itemsRef.current = items
  const setParentValueRef = useRef(parentCtx?.setFormValue)
  setParentValueRef.current = parentCtx?.setFormValue

  // Expand errorsConfig keyed by item.id so error state survives re-indexing when
  // siblings are removed. Memo fires when the set of item IDs changes or errorsConfig
  // changes; field-value edits don't change IDs so they don't trigger a rebuild.
  const itemIds = items.map((item) => item.id).join(',')
  const indexedConfig = useMemo<FormErrorsConfig>(() => {
    if (!errorsConfig) return {}
    const result: Record<string, ValidationEntry[]> = {}
    for (const item of items) {
      for (const [fieldId, rules] of Object.entries(errorsConfig)) {
        result[`${item.id}.${fieldId}`] = rules
      }
    }
    return result
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorsConfig, itemIds])

  const validation = useFormValidation(indexedConfig)

  // Trigger per-item field validation when the parent form is submitted so that
  // inline errors appear under the correct inputs.
  useEffect(() => {
    if (!parentCtx?.hasSubmitted || !errorsConfig) return
    itemsRef.current.forEach((item) => {
      const itemValues = item as FormValues
      for (const fieldId of Object.keys(errorsConfig)) {
        validation.validate(`${item.id}.${fieldId}`, itemValues[fieldId] ?? '', itemValues)
      }
    })
  }, [parentCtx?.hasSubmitted, errorsConfig, validation.validate])

  const addItem = useCallback(() => {
    if (itemsRef.current.length >= maxItems) return
    const newItem = { ...defaultItem, id: crypto.randomUUID() } as T
    setParentValueRef.current?.(id, [...itemsRef.current, newItem])
  }, [id, maxItems, defaultItem])

  const removeItem = useCallback(
    (itemId: string) => {
      setParentValueRef.current?.(
        id,
        itemsRef.current.filter((item) => item.id !== itemId)
      )
    },
    [id]
  )

  const updateItem = useCallback(
    (itemId: string, fieldId: string, value: unknown) => {
      setParentValueRef.current?.(
        id,
        itemsRef.current.map((item) =>
          item.id === itemId ? { ...item, [fieldId]: value } : item
        )
      )
    },
    [id]
  )

  const resolveLabel = (index: number): string => {
    const base = itemLabel ?? 'Item'
    return typeof base === 'function' ? base(index) : `${base} ${index + 1}`
  }

  const isAtMax = items.length >= maxItems

  return (
    <div className={joinClasses('sform-nested', `sform-nested--${layout}`, className)}>
      <div className="sform-nested-list">
        {items.length === 0 && <p className="sform-nested-empty">No items added yet.</p>}

        {items.map((item, index) => (
          <NestedFormItemProvider
            key={item.id}
            item={item as Record<string, unknown>}
            itemId={item.id}
            index={index}
            parentCtx={parentCtx}
            sharedValidation={validation}
            itemErrorsConfig={errorsConfig}
            onItemChange={updateItem}
          >
            <div className={layout === 'vertical' ? 'sform-nested-card' : 'sform-nested-item'}>
              {layout === 'vertical' && (
                <p className="sform-nested-card-heading">{resolveLabel(index)}</p>
              )}
              {children(item, index)}
              <div className="sform-nested-actions">
                <button
                  type="button"
                  className="sform-nested-remove"
                  onClick={() => removeItem(item.id)}
                  aria-label={`Remove ${resolveLabel(index)}`}
                >
                  Remove
                </button>
              </div>
            </div>
          </NestedFormItemProvider>
        ))}

        {layout === 'vertical' && !isAtMax && (
          <div
            className="sform-nested-card sform-nested-card--add"
            role="button"
            tabIndex={0}
            aria-label={addLabel}
            onClick={addItem}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') addItem()
            }}
          >
            <span>{addLabel}</span>
          </div>
        )}
      </div>

      {layout !== 'vertical' && (
        <div className="sform-nested-add">
          <button
            type="button"
            className="sform-btn sform-btn--secondary"
            disabled={isAtMax}
            onClick={addItem}
          >
            {addLabel}
          </button>
        </div>
      )}
    </div>
  )
}
