import type { UserActionsContextValue } from '../context/UserActionsContext'

// Animation name defined in src/styles/sform.css. Input components listen for
// this on animationstart to detect native browser autofill.
export const AUTOFILL_ANIMATION_NAME = 'sform-autofill-start'

// Queries all input/select elements in the form for active autofill state and
// reports any matches as completed interactions. Called at submit time as a
// fallback for when the CSS animation didn't fire (stylesheet not imported,
// browser differences, or autofill applied before listeners were attached).
export function reportAutofillFields(
  form: HTMLFormElement,
  ctx: UserActionsContextValue | null
): void {
  if (!ctx) return
  for (const el of form.querySelectorAll<HTMLElement>('input, select')) {
    if (el.id && isAutofilled(el)) {
      ctx.reportFieldActivity(el.id, { hasCompletedInteraction: true, allTrusted: true })
    }
  }
}

function isAutofilled(el: HTMLElement): boolean {
  try { if (el.matches(':-webkit-autofill')) return true } catch {}
  try { if (el.matches(':autofill')) return true } catch {}
  return false
}
