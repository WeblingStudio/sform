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
- Variables intentionally unused while awaiting context wiring are prefixed `_` (e.g. `_validation`) to suppress TypeScript `[6133]` without removing the hook call.
- No tsconfig or rollup config exists yet — TypeScript is run via Babel (`@babel/preset-react`).

## Architecture

### Directory structure

```
src/
  types.ts      # Shared types: OptionItem, FormValues, ValidationFn, ValidationEntry, FormErrorsConfig
  context/      # React contexts shared across the form tree
  hooks/        # Reusable logic consumed by components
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
| `ValidationEntry` | `{ label: string, callback: ValidationFn }` | One rule; `label` for ErrorList, `callback` return for InlineError |
| `FormErrorsConfig` | `Record<fieldId, ValidationEntry[]>` | All rules for all fields; passed to `<Form errorsConfig>` |

### Context layer

Three contexts drive all cross-component state (not yet implemented — stubs in `Form.tsx`):

- **`FormErrorsContext`** — holds `FormValidationResult` from `useFormValidation`; consumed by error components and `useSecureSubmit` to suppress submission.
- **`FormProgressContext`** — tracks current page, latest page reached, current node, and percentage complete for multi-page forms.
- **`UserActionsContext`** — audit log of user interactions. Each field hook (`useInteractionCheck`, `useEntryDuration`) reports its results here on blur. Memory is periodically cleared to avoid bloat, but suspicious flags must be preserved before the entry is dropped.

`<Form>` is the context provider root. All other components must be rendered inside it.

### Hook responsibilities and return shapes

#### `useEntryDuration()` — per field, `HTMLInputElement` only
Measures minimum interval between consecutive `onChange` events per focus session. Sets `isSuspicious` on blur if any interval < 50 ms.
```ts
{
  handlers: { onFocus, onChange, onBlur }  // attach to <input>
  isSuspicious: boolean   // FUTURE → UserActionsContext
  changeCount: number
  minKeystrokeInterval: number | null
}
```

#### `useInteractionCheck<T extends HTMLElement>()` — per field, generic
Tracks `isTrusted` on each event. `wasInteracted` only ever sets `true`. `allTrusted` only ever goes `false`.
```ts
{
  handlers: { onFocus, onChange, onBlur }  // T-typed; use <HTMLSelectElement> for selects
  wasInteracted: boolean  // FUTURE → UserActionsContext / useSecureSubmit gate
  allTrusted: boolean     // FUTURE → UserActionsContext
}
```

#### `usePreventSpamClicks()` — `Button` only
First click fires handler and locks. Additional clicks are counted silently.
```ts
{
  isLocked: boolean    // drives disabled on <button>
  clickCount: number   // FUTURE → UserActionsContext
  wrap(handler?)       // wraps onClick; call as wrap(externalOnClick)
  reset()              // FUTURE → called by FormErrorsContext on validation failure
}
```

#### `useFormValidation(config: FormErrorsConfig)` — `Form` only
Runs `ValidationEntry.callback(value, formValues)` per rule; stops at first failure per field.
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

1. **Honeypot** — `<Honeypot>` renders hidden fields; a filled honeypot aborts submission silently.
2. **Interaction check** — `useInteractionCheck` ensures each field was touched by a real DOM event, not script.
3. **Entry duration** — `useEntryDuration` compares keystroke timing against human-plausible ranges (< 50 ms between changes = suspicious).
4. **Options exposure** — `<SelectInput>` / `<RadioInput>` only expose options to the DOM on a user-triggered interaction, never on mount. Values are encrypted at render time and decrypted in form state only via a user-triggered change event.
5. **Spam click** — `usePreventSpamClicks` disables the submit button after the first click and counts repeat attempts.
6. **Secure submit** — `useSecureSubmit` runs all of the above plus attaches the CSRF token as a request header before the network call.

### Validation model

- Inline errors: shown on **blur**, sourced from `FormErrorsConfig` via `useFormValidation.validate()`.
- Error list: shown on **submit attempt** only; consumer gates `<ErrorList>` on a `hasSubmitted` flag.
- `<ErrorList>` uses `role="alert"` (announces on DOM insertion); `<InlineError>` uses `aria-live="polite"` (always in DOM, announces on content change).
- `<ErrorRefLink>` scroll+focus uses `requestAnimationFrame` to wait for any page navigation before locating the target field via `document.getElementById(fieldId)`.
- Submission is suppressed if `FormErrorsContext` contains any errors or if any security check fails.

### Component contracts

- **Interface inheritance**: components extend the HTML element their `...rest` spreads onto, not generically `HTMLAttributes<HTMLInputElement>`.
  - `Form` → `FormHTMLAttributes<HTMLFormElement>`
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

const onBlur: React.FocusEventHandler<HTMLInputElement> = (e) => {
  interaction.handlers.onBlur(e)
  duration.handlers.onBlur(e)
  externalOnBlur?.(e)
}
// attach onFocus / onChange / onBlur explicitly; spread inputRest (no event handler conflicts)
```

`RadioInput` applies `useInteractionCheck<HTMLFieldSetElement>()` on the fieldset; `onChange` from individual radios is cast to suppress the element-type mismatch (the `isTrusted` check inside is element-agnostic).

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
