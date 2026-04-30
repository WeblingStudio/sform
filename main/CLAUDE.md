# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm install          # install dependencies
pnpm build            # bundle with Rollup (rollup -c)
pnpm test             # run tests (framework TBD)
```

Package manager is **pnpm**. Bundler is **Rollup** with TypeScript. React 19 is a peer dependency — do not bundle it.

## TypeScript / React 19 notes

- `React.FormEvent` is **deprecated** in React 19 + TypeScript 6. Use `React.SubmitEvent<HTMLFormElement>` for form submit handlers.
- Variables intentionally unused while awaiting context wiring are prefixed `_` to suppress TypeScript `[6133]` without removing the hook call.
- No tsconfig or rollup config exists yet — TypeScript is run via Babel (`@babel/preset-react`).
- Hook return objects and event handlers are wrapped in `useMemo` / `useCallback` throughout. Stable references prevent cascade re-renders when context consumers only need to re-render on actual state changes. Do not remove these memos — the context tree depends on them.

## Architecture

### Directory structure

```
src/
  index.ts      # Public package entry point — re-exports all consumer-facing hooks, components, and types
  types.ts      # Shared types: OptionItem, FormValues, ValidationFn, ValidationEntry, FormErrorsConfig
  context/      # React contexts shared across the form tree
  hooks/        # Reusable logic consumed by components
  utils/        # Pure utility functions (e.g. class.ts → joinClasses)
  ui/
    control/    # Form and input components
    layout/     # Page, section, and column structure
    errors/     # Error display components
    progress/   # Multi-page progress indicator components
```

### Shared types (`src/types.ts`)

| Type | Shape | Purpose |
|------|-------|---------|
| `FormValues` | `Record<string, string>` | Current form state passed to validation callbacks |
| `OptionItem` | `{ label, value, disabled? }` | Option data for SelectInput / RadioInput |
| `ValidationFn` | `(value, formValues) => string \| null` | Returns error string or null |
| `ValidationEntry` | `{ label: string, validate: ValidationFn }` | One rule; `label` for ErrorList, `validate` return for InlineError |
| `FormErrorsConfig` | `Record<fieldId, ValidationEntry[]>` | All rules for all fields; passed to `<Form errorsConfig>` |

### Context layer

Three contexts drive all cross-component state:

- **`FormErrorsContext`** ✅ implemented — holds `FormValidationResult` + `inlineMode` + `hasSubmitted` + `formValues` + `setFormValue`; consumed by `useFormField`, `ErrorList`, and `useSecureSubmit`. Returns `null` when used outside a `<Form>` — all consumers degrade gracefully.
- **`UserActionsContext`** ✅ implemented — in-memory audit log of field interactions and security signals. Field components report to it on blur via `reportFieldActivity`; `Honeypot` reports via `reportHoneypotFill`; `Button` reports spam clicks via `reportSpamClicks`. Read by `useSecureSubmit` to gate submission. Returns `null` outside a `<Form>`.
  ```ts
  {
    reportFieldActivity(fieldId, interaction, duration?)  // called on blur by input components
    reportHoneypotFill(fieldName)                        // called by <Honeypot> on onChange
    reportSpamClicks(clickCount)                         // called by <Button> on clickCount change
    hasHoneypotFill: boolean      // monotonic — set once, never cleared
    hasSuspiciousActivity: boolean // monotonic — covers isSuspiciousEver + everUntrusted
    spamClickCount: number
    getFieldEntry(fieldId) → FieldAuditEntry | undefined // point query for useSecureSubmit
  }
  ```
  `FieldAuditEntry` carries `hasCompletedInteraction`, `allTrusted`, `everUntrusted` (sticky), `isSuspiciousEver` (sticky), `changeCount`, `minKeystrokeInterval`, and `lastReportedAt`. The log is bounded at 50 entries — non-suspicious entries are trimmed first; suspicious entries are never dropped.
- **`FormProgressContext`** — FUTURE. Tracks current page, latest page reached, current node, and percentage complete for multi-page forms.

`<Form>` is the context provider root. All other components must be rendered inside it.

#### Inner component pattern — `Form` / `FormCore`

`Form` renders `UserActionsProvider`, so hooks called inside `Form`'s own function body run **outside** the provider and get `null` context. To work around this, `Form` is a thin shell that renders `UserActionsProvider`, and all hook calls live in `FormCore` — an unexported inner component rendered as `UserActionsProvider`'s child:

```tsx
export function Form(props: FormProps) {
  return (
    <UserActionsProvider>
      <FormCore {...props} />  // hooks here can read UserActionsContext ✓
    </UserActionsProvider>
  )
}
```

Apply this same pattern for any future context providers added to `Form` (e.g. `FormProgressContext`).

### Hook responsibilities and return shapes

#### `useFormState(initialValues?)` — public API, consumed by `<Form formState>`
Manages controlled form state. Pass the result to `<Form formState={...}>` to enable tracked field values, cross-field validation on blur, and `isDirty` detection.
```ts
{
  values: FormValues                            // current field values, keyed by field id
  setValue: (fieldId: string, value: unknown) => void  // called automatically by input components
  setValues: (newValues: FormValues) => void    // batch-load saved or server-provided content
  reset: (toValues?: FormValues) => void        // reset to initial values, or to provided values
  isDirty: boolean                              // true if any value differs from initial
}
```
`initialValues` is captured in a `useRef` at mount so `isDirty` is stable regardless of inline object literals in the parent render. `isDirty` uses a union-of-keys check — keys added by conditional fields that get filled by the user count as dirty (intentional; conditional fields do not need zero-value declarations). When `formState` is absent from `<Form>`, submit falls back to `FormData`.

#### `useFormField(fieldId, propError?)` — all input components
Adapter between `FormErrorsContext` and individual input components. Returns `null` from all methods when used outside a `<Form>`.
```ts
{
  fieldError: string | null        // context is authoritative; propError is fallback for standalone use
  triggerValidation: (value: string) => void  // no-op unless inlineMode === 'blur'
  setFormValue: (value: unknown) => void      // writes to FormErrorsContext → useFormState
}
```
`triggerValidation` passes `ctx.formValues` to `validate()` so cross-field rules have access to the full current state at blur time.

#### `useEntryDuration()` — per field, `HTMLInputElement` only
Measures minimum interval between consecutive `onChange` events per focus session. Sets `isSuspicious` on blur if any interval < 50 ms. Resets on focus, so re-entry can clear the flag at the hook level — but `UserActionsContext` preserves `isSuspiciousEver` across re-reports.
```ts
{
  handlers: { onFocus, onChange, onBlur }  // attach to <input>
  isSuspicious: boolean        // → reported to UserActionsContext on blur
  changeCount: number
  minKeystrokeInterval: number | null
}
```

#### `useInteractionCheck<T extends HTMLElement>()` — per field, generic
Tracks `isTrusted` on each event. `hasCompletedInteraction` only ever sets `true`. `allTrusted` is evaluated at blur-end: it is set `true` only if the entire focus session (focus → changes → blur) was fully trusted. This allows legitimate users who accidentally triggered devtools to recover trust by completing a clean UI interaction. It never resets at focus-start (that would cause mid-session flicker).
```ts
{
  handlers: { onFocus, onChange, onBlur }  // T-typed; use <HTMLSelectElement> for selects
  hasCompletedInteraction: boolean  // → reported to UserActionsContext on blur
  allTrusted: boolean               // → reported to UserActionsContext on blur
}
```

#### `usePreventSpamClicks()` — `Button` only
First click fires handler and locks. Additional clicks are counted silently.
```ts
{
  isLocked: boolean         // drives disabled on <button>
  clickCount: number        // → reported to UserActionsContext via useEffect in Button
  onClickWrapper(handler?)  // wraps onClick; call as onClickWrapper(externalOnClick)
  reset()                   // called by Button when isLoading clears; resets clickCount to 0
}
```

#### `useSecureSubmit({ errorsConfig, csrfToken? })` — `FormCore` only (internal)
Reads `UserActionsContext` and gates submission. Called inside `FormCore` (inside `UserActionsProvider`) — never call it in a component that renders its own `UserActionsProvider`.
```ts
{
  isSubmissionSafe(submitValues: FormValues) → boolean
  // Blocks if: hasHoneypotFill || hasSuspiciousActivity
  // || any valued field in errorsConfig has no FieldAuditEntry with hasCompletedInteraction
  csrfHeaders: Record<string, string>  // { 'X-CSRF-Token': token } or {}
}
```

#### `useFormValidation(config: FormErrorsConfig)` — `Form` only
Runs `ValidationEntry.validate(value, formValues)` per rule; stops at first failure per field.
```ts
{
  errors: Record<fieldId, FieldError | null>
  hasErrors: boolean
  validate(fieldId, value, formValues?)    // call on blur
  validateAll(formValues)                  // call on submit; returns true if clean
  clearError(fieldId)
  clearAll()
  getInlineError(fieldId) → string | null  // for InlineError
  getErrorEntries() → { fieldId, label }[] // for ErrorList; preserves config key order
}
```

`FieldError` (exported from `useFormValidation.ts`):
```ts
{ message: string, label: string }
// message → InlineError display text
// label   → ErrorList / ErrorRefLink link text
```

### Security model

Security checks must **never interrupt a valid user action**. They run silently and either suppress submission or flag suspicious activity — they do not show errors to the user mid-interaction.

Layered checks, in order of operation:

1. **Honeypot** ✅ — `<Honeypot>` renders hidden fields; `onChange` reports to `UserActionsContext`; `useSecureSubmit` aborts submission silently if `hasHoneypotFill`.
2. **Interaction check** ✅ — `useInteractionCheck` ensures each field was touched by a real DOM event; results reported to `UserActionsContext` on blur; `useSecureSubmit` blocks if any valued field has no completed interaction.
3. **Entry duration** ✅ — `useEntryDuration` compares keystroke timing against human-plausible ranges (< 50 ms = suspicious); results reported to `UserActionsContext`; `useSecureSubmit` blocks on `hasSuspiciousActivity`.
4. **Options exposure** — FUTURE. `<SelectInput>` / `<RadioInput>` will only expose options to the DOM on a user-triggered interaction, never on mount. Values will be encrypted at render time and decrypted only via a user-triggered change event.
5. **Spam click** ✅ — `usePreventSpamClicks` disables the submit button after the first click and counts repeat attempts. Count is reported to `UserActionsContext` and included in `FormSubmitSecurity` for consumer telemetry. Not a blocking gate — the button `disabled` state already prevents double-submission.
6. **Secure submit** ✅ — `useSecureSubmit` (internal to `FormCore`) checks `UserActionsContext` signals and blocks `onSubmit` silently if any check fails. CSRF token is delivered to the consumer as `csrfHeaders` in the second argument of `onSubmit`.

`onSubmit` on `<Form>` has a custom signature (not the standard React `FormEventHandler`):
```ts
onSubmit?: (e: React.SubmitEvent<HTMLFormElement>, security: FormSubmitSecurity) => void

interface FormSubmitSecurity {
  csrfHeaders: Record<string, string>  // { 'X-CSRF-Token': token } or {}
  spamClickCount: number               // for consumer telemetry
}
```

`AddressInput` sub-fields are a known gap — they have no `useInteractionCheck` / `useEntryDuration` and do not report to `UserActionsContext`.

### Validation model

- **`inlineMode`** on `<Form>` controls when inline errors appear:
  - `'blur'` (default) — errors shown immediately on field blur via `useFormField.triggerValidation`
  - `'submit'` — blur is a no-op; errors appear only after the first submit attempt
  - `'page'` — same as submit for now; FUTURE: `FormProgressContext` will call `validateAll` for current-page fields on navigation
- Inline errors: sourced from `FormErrorsConfig` via `useFormValidation.validate(fieldId, value, formValues)`. `formValues` is passed from `FormErrorsContext` so cross-field rules have the full current state at blur time.
- Error list: self-populates from `FormErrorsContext` after the first submit attempt when placed inside a `<Form>`. Pass `errors` prop explicitly only when `onNavigate` callbacks are needed (multi-page forms).
- `<ErrorList>` uses `role="alert"` (announces on DOM insertion); `<InlineError>` uses `aria-live="polite"` (always in DOM, announces on content change).
- `<ErrorRefLink>` scroll+focus uses `requestAnimationFrame` to wait for any page navigation before locating the target field via `document.getElementById(fieldId)`.
- Submission is suppressed if `FormErrorsContext` contains any errors or if any security check fails.
- `CheckboxInput` stores form state as `'true'` (checked) or `''` (unchecked) — not as a boolean. This keeps `FormValues` as `Record<string, string>` and is consistent with validation rules that check for `'true'`.

### Component contracts

- **Interface inheritance**: components extend the HTML element their `...rest` spreads onto, not generically `HTMLAttributes<HTMLInputElement>`.
  - `Form` → `Omit<FormHTMLAttributes<HTMLFormElement>, 'onSubmit'>` (onSubmit is overridden with a custom two-argument signature — see Security model)
  - `TextInput`, `CheckboxInput`, `DateInput`, `CurrencyInput` → `InputHTMLAttributes<HTMLInputElement>`
  - `SelectInput` → `SelectHTMLAttributes<HTMLSelectElement>`
  - `RadioInput`, `AddressInput` → `FieldsetHTMLAttributes<HTMLFieldSetElement>`
  - `Button` → `ButtonHTMLAttributes<HTMLButtonElement>`
- `id` is required on every input component — it is the field key in form state, the label association, and the error anchor target.
- `required` is **not** a valid `<fieldset>` attribute — `RadioInput` and `AddressInput` destructure it from props and apply it to inner `<input>` elements only, never spread onto the fieldset.
- Styles are **vanilla CSS only**. Never use `!important`. All components accept a `className` prop that appends to the component's own class.

### Event handler composition pattern

Hooks are wired inside components by destructuring external handlers from `...rest` before spreading, then composing merged handlers:

```tsx
const { onChange: externalOnChange, onFocus: externalOnFocus, onBlur: externalOnBlur, ...inputRest } = rest
const interaction = useInteractionCheck()
const duration = useEntryDuration()
const { fieldError, triggerValidation, setFormValue } = useFormField(id, error)

const handleChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
  interaction.handlers.onChange(e)
  duration.handlers.onChange(e)
  setFormValue(e.currentTarget.value)   // updates FormErrorsContext → useFormState
  externalOnChange?.(e)
}

const handleBlur: React.FocusEventHandler<HTMLInputElement> = (e) => {
  interaction.handlers.onBlur(e)
  duration.handlers.onBlur(e)
  triggerValidation(e.currentTarget.value)
  userActionsCtx?.reportFieldActivity(
    id,
    { hasCompletedInteraction: interaction.hasCompletedInteraction, allTrusted: interaction.allTrusted },
    { isSuspicious: duration.isSuspicious, changeCount: duration.changeCount, minKeystrokeInterval: duration.minKeystrokeInterval }
  )
  externalOnBlur?.(e)
}
// attach onFocus / onChange / onBlur explicitly; spread inputRest (no event handler conflicts)
// Components without useEntryDuration (CheckboxInput, SelectInput, RadioInput) omit the duration arg
```

`RadioInput` applies `useInteractionCheck<HTMLFieldSetElement>()` on the fieldset; `onChange` from individual radios is cast to suppress the element-type mismatch (the `isTrusted` check inside is element-agnostic).

`AddressInput` calls `useFormField` once per sub-field and wires `onChange` / `onBlur` inline on each `<input>` — there is no shared `handleChange` handler.

### Utilities

**`src/utils/class.ts`** — `joinClasses(...classes)` filters falsy values and joins with a space. Use it everywhere a component builds a `className` from multiple parts. Never use inline `[...].filter(Boolean).join(' ')`.

```ts
joinClasses('sform-field', isActive && 'sform-field--active', className)
```

### CSS class naming

All classes use the `sform-` prefix.

```
sform                       <form> root
sform-field                 field wrapper div (text, date, select, currency)
sform-field--checkbox       checkbox variant
sform-field--radio          radio fieldset
sform-field--currency       currency field
sform-field--address        address fieldset
sform-currency-wrapper      symbol + input wrapper
sform-currency-symbol       $ / € decorative span
sform-address-row           per sub-field wrapper row
sform-radio-option          radio input + label pair
sform-error-slot            always-present aria-live span (InlineError mount point)
sform-error-slot--active    modifier when an error is present
sform-error-list            ErrorList wrapper
sform-error-list-heading    <p> heading inside ErrorList
sform-error-list-items      <ul> inside ErrorList
sform-error-link            ErrorRefLink <a>
sform-btn                   button base
sform-btn--primary / --secondary / --ghost
sform-btn-spinner           aria-hidden loading spinner
sform-visually-hidden       clip-rect screen-reader-only text (never display:none)
sform-optional              "(optional)" label annotation
```

`sform-visually-hidden` CSS must use the clip technique:
```css
position: absolute; width: 1px; height: 1px; padding: 0;
margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0);
white-space: nowrap; border: 0;
```

### Honeypot

`<Honeypot>` uses **inline styles only** (never a CSS class) for off-screen positioning — class names in stylesheets are detectable by bots that parse CSS. The hiding rule is: `position: absolute; left: -9999px; top: auto; width: 1px; height: 1px; overflow: hidden`. The `fieldName` prop defaults to `'website'`; never use `'honeypot'`, `'hp'`, or any obvious trap name. Multiple `<Honeypot>` instances on one page require unique `fieldName` values to avoid duplicate `id` attributes.
