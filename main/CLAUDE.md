# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm install          # install dependencies
pnpm build            # bundle with Rollup (rollup -c)
pnpm test             # run tests (framework TBD)
```

Package manager is **pnpm**. Bundler is **Rollup** with TypeScript. React 19 is a peer dependency — do not bundle it.

## Architecture

### Directory structure

```
src/
  context/    # React contexts shared across the form tree
  hooks/      # Reusable logic consumed by components
  ui/
    control/  # Form and input components
    layout/   # Page, section, and column structure
    errors/   # Error display components
    progress/ # Multi-page progress indicator components
```

### Context layer

Three contexts drive all cross-component state:

- **`FormErrorsContext`** — tracks validation errors per field; consumed by error components and `useSecureSubmit` to suppress submission.
- **`FormProgressContext`** — tracks current page, latest page reached, current node, and percentage complete for multi-page forms.
- **`UserActionsContext`** — audit log of user interactions (target field, event type, change duration, focused element, last/current value). Memory is periodically cleared to avoid bloat, but suspicious patterns (no real interaction, machine-speed input) must be flagged before the log entry is dropped.

`<Form>` is the context provider root. All other components must be rendered inside it.

### Hook responsibilities

| Hook | Responsibility |
|------|---------------|
| `useEntryDuration` | Measures time between keystrokes/changes; feeds bot-speed detection |
| `useInteractionCheck` | Verifies a field was interacted with by a real user event, not programmatically |
| `usePreventSpamClicks` | Disables a button after first click; counts clicks to detect spam |
| `useFormValidation` | Runs `FormErrorsConfig` rules per field; drives inline and list error state |
| `useSecureSubmit` | Orchestrates all security and validation checks before any network request |

### Security model

Security checks must **never interrupt a valid user action**. They run silently and either suppress submission or flag suspicious activity — they do not show errors to the user mid-interaction.

Layered checks, in order of operation:

1. **Honeypot** — `<Honeypot>` renders hidden fields; a filled honeypot aborts submission silently.
2. **Interaction check** — `useInteractionCheck` ensures each field was touched by a real DOM event, not script.
3. **Entry duration** — `useEntryDuration` compares keystroke timing against human-plausible ranges.
4. **Options exposure** — `<SelectInput>` / `<RadioInput>` only expose options to the DOM on a user-triggered interaction, never on mount. Values are encrypted at render time and decrypted in form state only via a user-triggered change event.
5. **Spam click** — `usePreventSpamClicks` disables the submit button after the first click and counts repeat attempts.
6. **Secure submit** — `useSecureSubmit` runs all of the above plus attaches the CSRF token as a request header before the network call.

### Validation model

- Inline errors: shown on **blur**, sourced from `FormErrorsConfig`.
- Error list: shown on **submit attempt**, with `<ErrorRefLink>` anchors that scroll to the offending field (and change page if multi-page).
- Submission is suppressed if `FormErrorsContext` contains any errors or if any security check fails.

### Component contracts

- All input components extend `React.HTMLAttributes<HTMLInputElement>` and pass unknown props through to the underlying element.
- `id` is required on every input component — it is the field key in form state, the label association, and the error anchor target.
- Styles are **vanilla CSS only**. Never use `!important`. All components accept a `className` prop that appends to the component's own class.
