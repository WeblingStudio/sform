# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm install          # install dependencies
pnpm build            # bundle with Rollup (rollup -c)
pnpm test             # run Vitest (all tests, single pass)
pnpm test:watch       # Vitest in watch mode
pnpm test:coverage    # coverage report (v8)
pnpm typecheck        # tsc --noEmit (type-only, no test run)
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
  utils/        # Pure utility functions (class.ts → joinClasses, validation.ts → oneOf / subsetOf / requireAtLeastOne)
  ui/
    control/    # Form and input components
    layout/     # Page, section, and column structure
    errors/     # Error display components
    progress/   # Multi-page progress indicator components
```

### Shared types (`src/types.ts`)

| Type | Shape | Purpose |
|------|-------|---------|
| `FormValues` | `Record<string, unknown>` | Current form state passed to validation callbacks. `unknown` because field values are heterogeneous: `string` for text/select/radio, `string[]` for checkbox groups, `'true'\|''` for single checkboxes. |
| `OptionItem` | `{ label, value, disabled? }` | Option data for SelectInput / RadioInput / CheckboxGroup |
| `ValidationFn` | `(value: unknown, formValues: FormValues) => string \| null` | Returns error string or null. Receives real values — never DOM tokens. |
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
    hasHoneypotFill: boolean       // monotonic — set once, never cleared
    hasSuspiciousActivity: boolean // monotonic — isSuspiciousEver only (sub-50ms keystrokes); hard gate
    hasUntrustedEvents: boolean    // monotonic — everUntrusted only (autofill, password managers,
                                   // extensions); telemetry only, NOT a submission gate
    spamClickCount: number
    getFieldEntry(fieldId) → FieldAuditEntry | undefined // point query for useSecureSubmit
  }
  ```
  `hasSuspiciousActivity` and `hasUntrustedEvents` are tracked separately because `isTrusted: false` events are produced by legitimate browser features (autofill, password managers) and are not a reliable bot signal. Only machine-speed keystrokes (`isSuspiciousEver`) are used as a hard gate.

  `FieldAuditEntry` carries `hasCompletedInteraction`, `allTrusted`, `everUntrusted` (sticky), `isSuspiciousEver` (sticky), `changeCount`, `minKeystrokeInterval`, and `lastReportedAt`. The log is bounded at 50 entries — entries without `isSuspiciousEver` are trimmed first; speed-suspicious entries are never dropped.
- **`FormProgressContext`** ✅ implemented — tracks current page, latest page reached, and percentage complete for multi-page forms. Also maintains a field→page registry (`registerFieldOnPage` / `getPageIndexForField` / `getFieldIdsByPageIndex`) populated by `usePageFieldRegistration` on component mount, used by `ErrorRefLink` to auto-navigate. Exposes `hasAttemptedPageNavigation` (set by `recordPageNavAttempt()` on next-click in `PageNavButton`; reset to `false` in `goToPage` only when the destination index differs from the current one — same-page calls from `ErrorRefLink` do not reset it) — read by `ErrorList` to decide when to surface page-filtered errors.
- **`FormPageContext`** ✅ implemented — provided by `<FormPage>`, exposes `pageId: string | null` to descendants. Read by `usePageFieldRegistration` to determine which page a field belongs to. Internal — not exported from `index.ts`.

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
  commit: (newBaseline: FormValues) => void     // overwrite initial values (e.g. load fetched values)
}
```
`initialValues` is captured in a `useRef` at mount so `isDirty` is stable regardless of inline object literals in the parent render. `isDirty` uses a union-of-keys check — keys added by conditional fields that get filled by the user count as dirty (intentional; conditional fields do not need zero-value declarations). When `formState` is absent from `<Form>`, submit falls back to `FormData`. `commit` will force `reset` and `isDirty` to use `newBaseline` values.

#### `useFormField(fieldId, propError?)` — all input components
Adapter between `FormErrorsContext` and individual input components. Returns `null` from all methods when used outside a `<Form>`.
```ts
{
  fieldError: string | null        // context is authoritative; propError is fallback for standalone use
  triggerValidation: (value: unknown) => void  // fires on blur always in 'blur' mode; also fires
                                               // on blur AND onChange after first submit OR after a failed
                                               // page navigation attempt (hasAttemptedPageNavigation) —
                                               // errors are visible in both cases, so they should clear eagerly
  setFormValue: (value: unknown) => void       // writes to FormErrorsContext → useFormState
}
```
`triggerValidation` accepts `unknown` — not `string` — because option-based fields pass `string[]` (checkbox groups) or real string values (after decryption). It passes `ctx.formValues` to `validate()` so cross-field rules have access to the full current state at blur time.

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
Tracks `isTrusted` on each event. All flags are monotonic — they only set, never unset — except `allTrusted` which can recover after a fully trusted session.
```ts
{
  handlers: { onFocus, onChange, onBlur }  // T-typed; use <HTMLSelectElement> for selects
  hasReceivedFocus: boolean     // true on first trusted onFocus; gates options out of the DOM
  hasCompletedInteraction: boolean  // true after a trusted focus → change → blur sequence
  allTrusted: boolean               // false if any event in the last session was untrusted;
                                    // recovers to true after a fully clean session
}
```
`hasReceivedFocus` uses a `useRef` guard inside the `onFocus` callback so the `useCallback` dep array stays empty (closes only over refs and state setters). `SelectInput` reads `hasReceivedFocus` to withhold `<Options>` from the DOM until a real user focuses the select.

#### `useEncryptedOptions(options: OptionItem[])` — option-based inputs
Generates a session-unique UUID token for each option value and maintains bidirectional maps in `useRef` (stable across re-renders, GC'd on unmount). Tokens for the same real value are always the same within a component's lifetime, so controlled inputs that store tokens across renders continue to work correctly.
```ts
{
  encryptedOptions: OptionItem[]  // same shape as options but .value replaced with UUID token
  decryptTrusted: (token: string, isTrusted: boolean) => string | null
  // Returns the real value only when isTrusted === true — mirrors useInteractionCheck's
  // trust model. Programmatic dispatches cannot recover real values.
  encryptToToken: (realValue: string) => string | null
  // Maps a real value to its token. Used by controlled inputs whose parents hold
  // real values (e.g. from server state) so checked/selected state resolves correctly.
}
```
Used by `SelectInput`, `RadioInput`, and `CheckboxGroup`. `CheckboxGroup` also tracks real selected values in a `realSelectedRef` — DOM reads are avoided entirely since DOM `.value` attributes are tokens after encryption.

#### `usePageFieldRegistration(fieldId)` — all input components
Registers a field with `FormProgressContext` so `ErrorRefLink` can navigate to the correct page automatically. No-op when called outside a `<FormPage>` or outside a `<Form>`. Returns nothing.

#### `usePreventSpamClicks()` — `Button` only
Counts clicks and optionally locks after the first. Subsequent clicks are always counted for telemetry but the handler is only called once.
```ts
{
  isLocked: boolean         // when true, Button applies aria-disabled + sform-btn--locked (NOT native disabled —
                            // aria-disabled keeps the element interactive so repeat clicks are still counted)
  clickCount: number        // → reported to UserActionsContext via useEffect in Button; also passed to onSpamClick
  onClickWrapper(handler?, lock?)  // lock=true engages isLocked after the first click; lock=false (default)
                                   // counts but does not lock — used when errors are present
  reset()                   // resets count and lock; called by Button on: isLoading true→false transition,
                            // hasErrors false→true transition, or 500ms fallback when isLoading not provided
}
```

#### `usePageValidation()` — `PageNavButton` only (internal)
Validates all fields registered on the current page. Called on every next-click so inline errors surface regardless of `inlineMode`. Returns errors synchronously from `validate()` return values — do not read `errorsCtx.getErrorEntries()` for the result since context state has not re-rendered at that point.
```ts
{
  validateCurrentPage: () => { isClean: boolean; pageErrors: Array<{ fieldId: string; label: string }> }
  // Iterates getFieldIdsByPageIndex(currentPageIndex), calls errorsCtx.validate(fieldId, value, formValues)
  // for each. Returns { isClean: true, pageErrors: [] } when called outside a <Form>.
}
```
`PageNavButton` calls `ctx.recordPageNavAttempt()` before `validateCurrentPage()` so that `ErrorList pageOnly` and the validation state update together in the same React batch.

#### `useSecureSubmit({ errorsConfig, csrfToken? })` — `FormCore` only (internal)
Reads `UserActionsContext` and gates submission. Called inside `FormCore` (inside `UserActionsProvider`) — never call it in a component that renders its own `UserActionsProvider`.
```ts
{
  isSubmissionSafe(submitValues: FormValues) → boolean
  // Blocks if: hasHoneypotFill || hasSuspiciousActivity (isSuspiciousEver only)
  // || any valued field in errorsConfig has no FieldAuditEntry with hasCompletedInteraction
  // Does NOT block on hasUntrustedEvents — autofill and password managers are legitimate.
  csrfHeaders: Record<string, string>  // { 'X-CSRF-Token': token } or {}
}
```

#### `useFormValidation(config: FormErrorsConfig)` — `Form` only
Runs `ValidationEntry.validate(value, formValues)` per rule; stops at first failure per field.
```ts
{
  errors: Record<fieldId, FieldError | null>
  hasErrors: boolean
  validate(fieldId, value: unknown, formValues?)  // call on blur
  validateAll(formValues)                          // call on submit; returns true if clean
                                                   // only validates currently-mounted fields
  clearError(fieldId)
  clearAll()
  getInlineError(fieldId) → string | null   // for InlineError
  getErrorEntries() → { fieldId, label }[]  // for ErrorList; preserves config key order
  registerDynamicField(fieldId, entries?)   // called by useFormField on mount; entries only
                                            // when field has required=true (auto-required rule)
  deregisterDynamicField(fieldId)           // called by useFormField on unmount; clears error
                                            // and removes field from the mounted-fields set so
                                            // validateAll skips it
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
3. **Entry duration** ✅ — `useEntryDuration` compares keystroke timing against human-plausible ranges (< 50 ms = suspicious); results reported to `UserActionsContext` as `isSuspiciousEver`; `useSecureSubmit` blocks on `hasSuspiciousActivity` (which covers `isSuspiciousEver` only — not `everUntrusted`, since autofill and password managers produce `isTrusted: false` events legitimately).
4. **Option value encryption** ✅ — `useEncryptedOptions` replaces every option `.value` with a session-unique UUID token in the DOM. `decryptTrusted` recovers the real value only when `e.nativeEvent.isTrusted === true` — programmatic dispatches cannot recover values. `SelectInput` additionally withholds the entire `<Options>` subtree from the DOM until the first trusted `onFocus` (`hasReceivedFocus`), preventing cold HTML scraping of the option list. Radio and checkbox options are always present in the DOM (they are the visible UI) but their values are still encrypted.
5. **Spam click** ✅ — `usePreventSpamClicks` counts repeat clicks and optionally locks the button after the first. When locked, `Button` uses `aria-disabled` + `sform-btn--locked` rather than the native `disabled` attribute — this keeps the element interactive so repeat clicks still fire and can be counted. Native `disabled` is reserved for `isLoading` (a genuine inability to interact). Count is reported to `UserActionsContext`, included in `FormSubmitSecurity.spamClickCount`, and delivered per-click via the `onSpamClick` prop on `Button`. Not a security gate — a determined bot would not click at all. Value is UX telemetry: indicates user frustration or perceived unresponsiveness.
6. **Secure submit** ✅ — `useSecureSubmit` (internal to `FormCore`) checks `UserActionsContext` signals and blocks `onSubmit` silently if any check fails. CSRF token is delivered to the consumer as `csrfHeaders` in the second argument of `onSubmit`.

`onSubmit` on `<Form>` has a custom signature (not the standard React `FormEventHandler`):
```ts
onSubmit?: (e: React.SubmitEvent<HTMLFormElement>, security: FormSubmitSecurity) => void

interface FormSubmitSecurity {
  csrfHeaders: Record<string, string>  // { 'X-CSRF-Token': token } or {}
  spamClickCount: number               // for consumer telemetry
  hasUntrustedEvents: boolean          // autofill / password manager activity — telemetry only
}
```

`AddressInput` uses a single `useInteractionCheck<HTMLFieldSetElement>()` on the fieldset. On fieldset exit (focus leaving the group), it calls `reportFieldActivity` for each sub-field ID (`${id}-street`, `${id}-city`, etc.) with the shared fieldset interaction state. Autofill is detected per sub-field via `animationstart` on each `<input class="sform-input">` — when any sub-field fires, all sub-field IDs are reported as `{ hasCompletedInteraction: true, allTrusted: true }` since browser address autofill fills the group atomically. `useEntryDuration` is not applied to address sub-fields.

**FUTURE:** option value encryption at render time (replacing tokens with cryptographically signed values) and DOM exposure gating for radio/checkbox groups once a UI pattern that doesn't degrade the visible form is identified.

### Validation model

- **`inlineMode`** on `<Form>` controls when inline errors appear:
  - `'blur'` (default) — errors shown immediately on field blur via `useFormField.triggerValidation`
  - `'submit'` — blur is a no-op; errors appear only after the first submit attempt
    After the first submit attempt, `triggerValidation` runs on both blur and `onChange` so errors clear eagerly as the user corrects each field — including fields filled by browser autofill (which may not trigger blur). The same eager-clearing behaviour applies in `'page'` mode after a failed page navigation attempt (`hasAttemptedPageNavigation`).
  - `'page'` — same as submit for now; FUTURE: `FormProgressContext` will call `validateAll` for current-page fields on navigation
- Inline errors: sourced from `FormErrorsConfig` via `useFormValidation.validate(fieldId, value, formValues)`. `formValues` is passed from `FormErrorsContext` so cross-field rules have the full current state at blur time.
- Error list: self-populates from context in two automatic modes — after a next-click (`hasAttemptedPageNavigation`, current page errors only) and after a submit attempt (`hasSubmitted`, all errors). Pass `errors` explicitly only when `onNavigate` callbacks are needed (e.g. an external router).
- `<ErrorList>` uses `role="alert"` (announces on DOM insertion); `<InlineError>` uses `aria-live="polite"` (always in DOM, announces on content change).
- `<ErrorRefLink>` navigates to the correct page automatically via `FormProgressContext.getPageIndexForField` when the field was registered by `usePageFieldRegistration`. Pass `onNavigate` to override with external router navigation (e.g. React Router). After navigation, scroll+focus is deferred via `requestAnimationFrame`.
- Submission is suppressed if `FormErrorsContext` contains any errors or if any security check fails.
- **CheckboxSingle** stores form state as `'true'` (checked) or `''` (unchecked) — not a boolean. Validation rules check for `'true'`.
- **CheckboxGroup** stores form state as `string[]` of real (decrypted) selected values. `required` must **not** be placed on individual checkbox inputs — on a checkbox it means that specific input must always be checked, not "at least one". Use `aria-required` on the fieldset and enforce the constraint via a `ValidationFn`.
- **Unmounted fields are excluded from validation automatically.** `useFormField` calls `registerDynamicField(fieldId)` on mount and `deregisterDynamicField(fieldId)` on unmount. `deregisterDynamicField` removes the field from an internal `mountedFieldsRef` set and clears its error. `validateAll` skips fields not in that set, so fields hidden inside a `ConditionalSection` never block submission. This means `errorsConfig` can include keys for conditional fields without needing to be dynamically updated.
- **`ConditionalSection` accepts an `onUnmount` prop** called when the section transitions from visible to hidden. Use it to clear values from `useFormState` for fields that are no longer shown — combined with the automatic validation exclusion above, this keeps both form state and validation state clean when sections hide.

### Component contracts

- **Interface inheritance**: components extend the HTML element their `...rest` spreads onto, not generically `HTMLAttributes<HTMLInputElement>`.
  - `Form` → `Omit<FormHTMLAttributes<HTMLFormElement>, 'onSubmit'>` (onSubmit is overridden with a custom two-argument signature — see Security model)
  - `TextInput`, `DateInput`, `CurrencyInput` → `InputHTMLAttributes<HTMLInputElement>`
  - `CheckboxInput` — discriminated union dispatched on the presence of `options`:
    - **`CheckboxSingleProps`** extends `InputHTMLAttributes<HTMLInputElement>` — renders `<div>` + single `<input type="checkbox">` + `<label>`
    - **`CheckboxGroupProps`** extends `Omit<FieldsetHTMLAttributes<HTMLFieldSetElement>, 'onChange'>` — renders `<fieldset>` + `<legend>` + one `<input type="checkbox">` per option; `onChange?: (selected: string[]) => void` (real values, not tokens)
  - `SelectInput` → `SelectHTMLAttributes<HTMLSelectElement>`
  - `RadioInput`, `AddressInput` → `FieldsetHTMLAttributes<HTMLFieldSetElement>`
  - `Button` → `ButtonHTMLAttributes<HTMLButtonElement>`
- `id` is required on every input component — it is the field key in form state, the label association, and the error anchor target.
- `required` is **not** a valid `<fieldset>` attribute — `RadioInput`, `AddressInput`, and `CheckboxGroup` destructure it from props and apply `aria-required` on the fieldset; inner inputs get `required` only where semantically correct (radio buttons, not checkboxes).
- Styles are **vanilla CSS only**. Never use `!important`. All components accept a `className` prop that appends to the component's own class.
- Every input component must call `usePageFieldRegistration(id)` so `ErrorRefLink` can auto-navigate to the correct page. `AddressInput` calls it once per sub-field (`${id}-street`, `${id}-city`, etc.). The failure mode for omitting this call is graceful — the error link still works, it just won't navigate to the right page first.
- **`FormPageList`** does not accept `children`. It reads `pages` from `useFormProgressContext` and renders them via a `renderItem: (props: FormPageListItemProps) => ReactNode` render prop. `FormPageListItemProps` is `{ pageId: string, label: string, pageIndex: number, progressState: PageProgressState, hasErrors: boolean, goToPage: () => void }` — both types are exported from `index.ts`. `progressState` (`'current' | 'visited' | 'enabled' | 'disabled'`) is derived from `currentPageIndex` and `furthestPageIndex`; the `allowForwardNavigation` prop (default `false`) makes all pages ahead of the current position `'enabled'` instead of `'disabled'`. `hasErrors` is independent — it is `true` when any field registered on that page has an active validation error (via `FormErrorsContext.getErrorEntries()` cross-referenced with `getPageIndexForField`), and can be `true` on any visited page including the current one. Renders `null` when there are no registered pages or when used outside a `<Form>`. The wrapper div gets `sform-page-list` plus any consumer-supplied `className`. Item components can call `useFormProgressContext()` themselves to access `goToPage` and other navigation helpers.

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
  triggerValidation(e.currentTarget.value)  // no-op until errors are visible; clears eagerly after submit or failed page navigation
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

**Encrypted option components** (`SelectInput`, `RadioInput`, `CheckboxGroup`) follow the same pattern but add `useEncryptedOptions` and a real-value ref:

```tsx
const { encryptedOptions, decryptTrusted, encryptToToken } = useEncryptedOptions(options)
const lastRealValueRef = useRef<string>('')   // or useRef<string[]>([]) for CheckboxGroup

const handleChange: React.ChangeEventHandler<...> = (e) => {
  interaction.handlers.onChange(e)
  const realValue = decryptTrusted(e.currentTarget.value, e.nativeEvent.isTrusted)
  if (realValue !== null) {
    lastRealValueRef.current = realValue   // keep ref in sync for blur-time validation
    setFormValue(realValue)
    externalOnChange?.(e)
  }
}

const handleBlur: React.FocusEventHandler<...> = (e) => {
  interaction.handlers.onBlur(e)
  triggerValidation(lastRealValueRef.current)  // never a token — always the real value
  ...
}
```

`RadioInput` and `CheckboxGroup` apply `useInteractionCheck<HTMLFieldSetElement>()` on the fieldset; `onChange` from child inputs is cast to suppress the element-type mismatch (the `isTrusted` check inside is element-agnostic).

`CheckboxGroup` tracks selected real values exclusively in `realSelectedRef` — DOM reads via `querySelectorAll` are not used because DOM `.value` attributes are tokens.

`AddressInput` uses a single `useInteractionCheck<HTMLFieldSetElement>()` on the fieldset, destructures `onFocus`/`onBlur` from `...rest`, and adds `handleFocus`, `handleBlur`, and `handleAnimationStart`. `handleChange(field, e)` casts the event to `HTMLFieldSetElement` before forwarding to `interaction.handlers.onChange` (same pattern as `CheckboxGroup`). On fieldset blur — with the `e.currentTarget.contains(e.relatedTarget)` guard — it reports all six sub-field IDs via `reportFieldActivity`. `handleAnimationStart(field, e)` fires on each sub-field input's `animationstart` and reports all sub-field IDs as trusted immediately.

### Utilities

**`src/utils/class.ts`** — `joinClasses(...classes)` filters falsy values and joins with a space. Use it everywhere a component builds a `className` from multiple parts. Never use inline `[...].filter(Boolean).join(' ')`.

```ts
joinClasses('sform-field', isActive && 'sform-field--active', className)
```

**`src/utils/validation.ts`** — `ValidationFn` factory functions for enumeration checks. All receive real option values (never tokens) because `FormValues` is always populated with decrypted values.

| Factory | Use with | What it checks |
|---------|----------|----------------|
| `oneOf(options, message?)` | `SelectInput`, `RadioInput` | Value is a known real option value |
| `subsetOf(options, message?)` | `CheckboxGroup` | Every selected value is a known real option value. Empty selection passes — combine with `requireAtLeastOne`. |
| `requireAtLeastOne(message?)` | `CheckboxGroup`, `CheckboxSingle` | At least one item selected (`string[].length > 0`) or non-empty string |

```ts
errorsConfig={{
  country:   [{ label: 'Country',   validate: oneOf(countryOptions) }],
  interests: [{ label: 'Interests', validate: requireAtLeastOne('Select at least one.') },
              { label: 'Interests', validate: subsetOf(interestOptions) }],
}}
```

### CSS class naming

All classes use the `sform-` prefix.

```
sform                         <form> root
sform-field                   field wrapper div (text, date, select, currency)
sform-field--checkbox         single checkbox wrapper div
sform-field--checkbox-group   checkbox group fieldset
sform-field--radio            radio fieldset
sform-field--currency         currency field
sform-field--address          address fieldset
sform-currency-wrapper        symbol + input wrapper
sform-currency-symbol         $ / € decorative span
sform-address-row             per sub-field wrapper row
sform-radio-option            radio input + label pair
sform-checkbox-option         checkbox input + label pair (inside a checkbox group)
sform-input--error            modifier on <input> when fieldError is set
sform-select--error           modifier on <select> when fieldError is set
sform-fieldset--error         modifier on <fieldset> (RadioInput, CheckboxGroup) when fieldError is set
sform-field--error            modifier on wrapper <div> (CheckboxSingle) when fieldError is set
sform-error-slot              always-present aria-live span (InlineError mount point)
sform-error-slot--active      modifier when an error is present
sform-error-list              ErrorList wrapper
sform-error-list-heading      <p> heading inside ErrorList
sform-error-list-items        <ul> inside ErrorList
sform-error-link              ErrorRefLink <a>
sform-btn                     button base
sform-btn--primary / --secondary / --ghost
sform-btn--locked               spam gate engaged (aria-disabled, cursor:not-allowed, opacity:0.6)
sform-btn-spinner             aria-hidden loading spinner
sform-visually-hidden         clip-rect screen-reader-only text (never display:none)
sform-optional                "(optional)" label annotation
```

`sform-visually-hidden` CSS must use the clip technique:
```css
position: absolute; width: 1px; height: 1px; padding: 0;
margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0);
white-space: nowrap; border: 0;
```

### Honeypot

`<Honeypot>` uses **inline styles only** (never a CSS class) for off-screen positioning — class names in stylesheets are detectable by bots that parse CSS. The hiding rule is: `position: absolute; left: -9999px; top: auto; width: 1px; height: 1px; overflow: hidden`. The `fieldName` prop defaults to `'website'`; never use `'honeypot'`, `'hp'`, or any obvious trap name. Multiple `<Honeypot>` instances on one page require unique `fieldName` values to avoid duplicate `id` attributes.

### Option IDs in grouped inputs

`RadioInput` generates child input IDs as `${id}-${index}` (via `Options`). `CheckboxGroup` follows the same convention. React `key` uses the real option value (not the index, not the token) for stable reconciliation. This means:
- DOM IDs are not tied to option values — no value leakage through IDs.
- `label[for]` and `input[id]` always match within a render.
- If options reorder, React reconciles by key (real value), then reassigns index-based IDs — acceptable for static option lists.

---

## Testing

### Framework and config

**Vitest** + **React Testing Library** + **jsdom**. Config lives in `vitest.config.ts` at the repo root.

- `test/setup.ts` — imports `@testing-library/jest-dom` matchers and stubs `requestAnimationFrame` synchronously (jsdom does not implement it; the stub lets `ErrorRefLink` tests run without `waitFor`).
- `test/helpers/events.ts` — `makeFocusEvent`, `makeBlurEvent`, `makeChangeEvent` factories with controllable `isTrusted`. **Uses plain object mocks** (`{ nativeEvent: { isTrusted } }`) — not real `FocusEvent`/`Event` instances, because jsdom marks `isTrusted` as non-configurable so `Object.defineProperty` fails on real events.
- `test/helpers/renderWithProviders.tsx` — `renderWithForm` (wraps in `<Form>`) and `renderWithUserActions` (wraps in `<UserActionsProvider>` and captures context value into a ref for post-event assertions). Never mock own context modules — use real providers.

### Test file locations

Co-located with source:
```
src/utils/class.test.ts
src/utils/validation.test.ts
src/hooks/useFormState.test.ts
src/hooks/useFormValidation.test.ts
src/hooks/useInteractionCheck.test.ts
src/hooks/useEntryDuration.test.ts
src/hooks/useEncryptedOptions.test.ts
src/hooks/useFormField.test.ts
src/hooks/usePreventSpamClicks.test.ts
src/hooks/usePageValidation.test.ts
src/hooks/useSecureSubmit.test.ts
```

### Mocking patterns

| What | How |
|------|-----|
| `crypto.randomUUID` | `vi.spyOn(crypto, 'randomUUID').mockImplementation(...)` in `beforeEach`; always `vi.restoreAllMocks()` in `afterEach` |
| `Date.now` / timers | `vi.useFakeTimers()` + `vi.setSystemTime()` + `vi.advanceTimersByTime()` |
| `isTrusted` on events | Plain object mock: `{ nativeEvent: { isTrusted } }` — **never** `Object.defineProperty` on a real Event instance |
| `requestAnimationFrame` | Synchronous stub in `test/setup.ts` — global, no per-test setup needed |
| Context values | **Never mock** — wrap in real providers. Use `FormErrorsProvider` with a `vi.fn()`-populated value object for hook-level tests; use `renderWithForm` / `renderWithUserActions` for component tests |

### Sharing context between hook calls in the same provider

When a test needs to call two hooks that must share one provider instance (e.g. `useUserActionsContext` + `useSecureSubmit`), combine them in a single `renderHook` callback:

```ts
function useCombo(config: FormErrorsConfig) {
  return {
    ctx: useUserActionsContext(),
    secure: useSecureSubmit({ errorsConfig: config }),
  }
}
const { result } = renderHook(() => useCombo(config), { wrapper: makeWrapper() })
```

Do **not** use two separate `renderHook` calls with two separate `makeWrapper()` instances — they create two independent provider trees and context changes in one are invisible to the other.

### Avoiding trivially-passing tests

Before committing a test, verify it would **fail** if the implementation were broken in the way it is testing.

Key failure modes to check:

1. **No `expect()` call** — "should not throw" tests must use `expect(() => { ... }).not.toThrow()`, not just bare `act(...)`.
2. **Null-coalescing fallback** — for precedence tests (e.g. context error over propError), also include the inverse: context present but returning `null` + propError present → result must still be `null`. Without that case, a broken `ctx.getInlineError(id) ?? propError` passes.
3. **Tautological type assertions** — `expect(typeof x).toBe('boolean')` is always true in TypeScript; use concrete value assertions (`expect(x).toBe(true)`) instead.
4. **Spy not called vs. never wired** — if testing that a function is _not_ called, confirm the spy is actually attached to something the code under test could reach; an unwired spy never fires regardless of implementation.
