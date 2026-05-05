'use client'

import Link from 'next/link'
import {
  Form, Honeypot, TextInput, DateInput, SelectInput, Button,
  FormPageList, FormPage, PageNavButton,
  ProgressBar, ProgressState,
  ErrorList, useFormState,
} from '@webling/sform'
import type { FormErrorsConfig, OptionItem } from '@webling/sform'

const CONTACT_OPTIONS: OptionItem[] = [
  { label: 'Email', value: 'email' },
  { label: 'Phone', value: 'phone' },
  { label: 'Either', value: 'either' },
]

const ROLE_OPTIONS: OptionItem[] = [
  { label: 'Individual contributor', value: 'ic' },
  { label: 'Team lead', value: 'lead' },
  { label: 'Manager', value: 'manager' },
  { label: 'Executive', value: 'exec' },
]

const errorsConfig = {
  firstname: [{ label: 'First name is required', validate: (v) => (v ? null : 'Required.') }],
  lastname: [{ label: 'Last name is required', validate: (v) => (v ? null : 'Required.') }],
  email: [
    { label: 'Email is required', validate: (v) => (v ? null : 'Required.') },
    { label: 'Email format is invalid', validate: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v)) ? null : 'Enter a valid email.') },
  ],
  company: [{ label: 'Company is required', validate: (v) => (v ? null : 'Required.') }],
} satisfies FormErrorsConfig

export default function MultiPagePage() {
  const formState = useFormState()

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-12">
      <div className="mx-auto max-w-lg">
        <Link href="/" className="text-xs text-indigo-600 hover:underline mb-6 inline-block">← Back</Link>
        <h1 className="text-xl font-bold text-gray-900 mb-1">Multi-Page Form</h1>
        <p className="text-xs text-gray-500 mb-6">
          FormPage, FormPageList, PageNavButton, ProgressBar, and ProgressState. Field errors lock page navigation.
        </p>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <Form
            formState={formState}
            errorsConfig={errorsConfig}
            inlineMode="page"
            onSubmit={(e, security) => {
              console.log('[CLIENT] [multi-page] Form submitted:', formState.values)
              console.log('[CLIENT] [multi-page] Security info:', security)

              fetch('/api/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...security.csrfHeaders },
                body: JSON.stringify({ formId: 'multi-page', values: formState.values }),
              }).then((r) => r.json()).then((res) => {
                console.log('[CLIENT] [multi-page] Server response:', res)
              })
            }}
          >
            <ProgressBar />
            <ProgressState />
            <Honeypot />

            <FormPageList>
              <FormPage pageId="personal" label="Personal">
                <ErrorList heading="Fix these errors before continuing:" />
                <TextInput
                  id="firstname"
                  label="First name"
                  required
                  onChange={(e) => console.log('[CLIENT] [multi-page] firstname:', e.currentTarget.value)}
                />
                <TextInput
                  id="lastname"
                  label="Last name"
                  required
                  onChange={(e) => console.log('[CLIENT] [multi-page] lastname:', e.currentTarget.value)}
                />
                <DateInput
                  id="dob"
                  label="Date of birth"
                  onChange={(e) => console.log('[CLIENT] [multi-page] dob:', e.currentTarget.value)}
                />
                <div className="flex justify-end pt-1">
                  <PageNavButton direction="next" />
                </div>
              </FormPage>

              <FormPage pageId="contact" label="Contact">
                <ErrorList heading="Fix these errors before continuing:" />
                <TextInput
                  id="email"
                  label="Email"
                  type="email"
                  required
                  onChange={(e) => console.log('[CLIENT] [multi-page] email:', e.currentTarget.value)}
                />
                <TextInput
                  id="phone"
                  label="Phone"
                  type="tel"
                  onChange={(e) => console.log('[CLIENT] [multi-page] phone:', e.currentTarget.value)}
                />
                <SelectInput
                  id="contact-preference"
                  label="Preferred contact method"
                  options={CONTACT_OPTIONS}
                  placeholder="Select…"
                  onChange={(e) => console.log('[CLIENT] [multi-page] contact-preference (DOM):', e.currentTarget.value)}
                />
                <div className="flex justify-between pt-1">
                  <PageNavButton direction="previous" />
                  <PageNavButton direction="next" />
                </div>
              </FormPage>

              <FormPage pageId="professional" label="Professional">
                <TextInput
                  id="company"
                  label="Company"
                  required
                  onChange={(e) => console.log('[CLIENT] [multi-page] company:', e.currentTarget.value)}
                />
                <SelectInput
                  id="role"
                  label="Role"
                  options={ROLE_OPTIONS}
                  placeholder="Select a role…"
                  onChange={(e) => console.log('[CLIENT] [multi-page] role (DOM):', e.currentTarget.value)}
                />
                <div className="flex justify-between pt-1">
                  <PageNavButton direction="previous" />
                  <Button type="submit">Submit application</Button>
                </div>
              </FormPage>
            </FormPageList>
          </Form>
        </div>
      </div>
    </main>
  )
}
