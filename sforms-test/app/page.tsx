import Link from 'next/link'

const TEST_SCENARIOS = [
  {
    href: '/simple',
    title: 'Simple Form',
    description: 'Basic form with text inputs, honeypot, and uncontrolled submission via FormData.',
  },
  {
    href: '/validation',
    title: 'Form with Validation',
    description: 'errorsConfig with per-field rules, ErrorList, and inlineMode="blur".',
  },
  {
    href: '/controlled',
    title: 'Controlled Form (useFormState)',
    description: 'Tracked values, isDirty flag, reset(), and commit() with async-loaded data.',
  },
  {
    href: '/options',
    title: 'Option Inputs',
    description: 'SelectInput, RadioInput, CheckboxInput (single + group) with oneOf / subsetOf / requireAtLeastOne validators.',
  },
  {
    href: '/multi-page',
    title: 'Multi-Page Form',
    description: 'FormPage, FormPageList, PageNavButton, ProgressBar, and ProgressState.',
  },
  {
    href: '/layout-demo',
    title: 'Layout Features',
    description: 'FormSection, FormColumns, ConditionalSection, and AddressInput.',
  },
] as const

export default function IndexPage() {
  return (
    <main className="min-h-screen bg-gray-50 px-6 py-12">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">sform Test Environment</h1>
        <p className="text-sm text-gray-500 mb-8">
          Open the browser console to see change logs. Check the server terminal for submission logs.
        </p>
        <ul className="flex flex-col gap-3">
          {TEST_SCENARIOS.map(({ href, title, description }) => (
            <li key={href}>
              <Link
                href={href}
                className="block p-4 bg-white rounded-lg border border-gray-200 hover:border-indigo-400 hover:shadow-sm transition-all"
              >
                <p className="font-semibold text-gray-900 text-sm">{title}</p>
                <p className="text-xs text-gray-500 mt-0.5">{description}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
