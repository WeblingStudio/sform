'use client'

import Link from 'next/link'
import {
  Form, Honeypot, TextInput, RadioInput, CheckboxInput, Button,
  FormSection, FormColumns, ConditionalSection, AddressInput, ErrorList,
  useFormState, oneOf, requireAtLeastOne,
} from '@webling/sform'
import type { FormErrorsConfig, OptionItem } from '@webling/sform'

const EMPLOYMENT_OPTIONS: OptionItem[] = [
  { label: 'Employed', value: 'employed' },
  { label: 'Self-employed', value: 'self' },
  { label: 'Unemployed', value: 'unemployed' },
  { label: 'Student', value: 'student' },
]

const errorsConfig = {
  firstname: [{ label: 'First name is required', validate: (v) => (v ? null : 'Required.') }],
  lastname: [{ label: 'Last name is required', validate: (v) => (v ? null : 'Required.') }],
  email: [{ label: 'Email is required', validate: (v) => (v ? null : 'Required.') }],
  employment: [{ label: 'Employment status is required', validate: oneOf(EMPLOYMENT_OPTIONS, 'Select a valid option.') }],
  employer: [{ label: 'Employer name is required', validate: (v) => (v ? null : 'Required.') }],
  'billing-street': [{ label: 'Street address is required', validate: (v) => (v ? null : 'Required.') }],
  'billing-city': [{ label: 'City is required', validate: (v) => (v ? null : 'Required.') }],
  terms: [{ label: 'You must accept the terms of service', validate: requireAtLeastOne('You must accept the terms of service.') }],
} satisfies FormErrorsConfig

export default function LayoutDemoPage() {
  const formState = useFormState()
  const isEmployed = ['employed', 'self'].includes(formState.values.employment as string)

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-12">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-xs text-indigo-600 hover:underline mb-6 inline-block">← Back</Link>
        <h1 className="text-xl font-bold text-gray-900 mb-1">Layout Features</h1>
        <p className="text-xs text-gray-500 mb-6">
          FormSection, FormColumns, ConditionalSection (employment-conditional employer field), and AddressInput.
        </p>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <Form
            formState={formState}
            errorsConfig={errorsConfig}
            inlineMode="blur"
            onSubmit={(e, security) => {
              console.log('[CLIENT] [layout-demo] Form submitted:', formState.values)
              console.log('[CLIENT] [layout-demo] Security info:', security)

              fetch('/api/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...security.csrfHeaders },
                body: JSON.stringify({ formId: 'layout-demo', values: formState.values }),
              }).then((r) => r.json()).then((res) => {
                console.log('[CLIENT] [layout-demo] Server response:', res)
              })
            }}
          >
            <ErrorList heading="Please fix the following errors:" />
            <Honeypot />

            <FormSection heading="Personal details" description="As they appear on official documents.">
              <FormColumns columns={2}>
                <TextInput
                  id="firstname"
                  label="First name"
                  required
                  onChange={(e) => console.log('[CLIENT] [layout-demo] firstname:', e.currentTarget.value)}
                />
                <TextInput
                  id="lastname"
                  label="Last name"
                  required
                  onChange={(e) => console.log('[CLIENT] [layout-demo] lastname:', e.currentTarget.value)}
                />
              </FormColumns>
              <TextInput
                id="email"
                label="Email"
                type="email"
                required
                onChange={(e) => console.log('[CLIENT] [layout-demo] email:', e.currentTarget.value)}
              />
            </FormSection>

            <FormSection heading="Employment">
              <RadioInput
                id="employment"
                legend="Employment status"
                options={EMPLOYMENT_OPTIONS}
                required
                onChange={(e) => console.log('[CLIENT] [layout-demo] employment (DOM):', e.currentTarget.value)}
              />
              <ConditionalSection visible={isEmployed} onUnmount={() => formState.setValue('employer', '')}>
                <TextInput
                  id="employer"
                  label="Employer name"
                  required={isEmployed}
                  onChange={(e) => console.log('[CLIENT] [layout-demo] employer:', e.currentTarget.value)}
                />
              </ConditionalSection>
            </FormSection>

            <FormSection heading="Billing address">
              <AddressInput id="billing" legend="Billing address" required />
            </FormSection>

            <CheckboxInput
              id="terms"
              label={<>I accept the <a href="#" className="underline text-indigo-600">terms of service</a></>}
              required
              onChange={(e) => console.log('[CLIENT] [layout-demo] terms:', e.currentTarget.checked)}
            />

            <div className="text-xs text-gray-400 bg-gray-50 rounded px-3 py-2 font-mono">
              formState.values: {JSON.stringify(formState.values)}
            </div>

            <Button type="submit">Submit application</Button>
          </Form>
        </div>
      </div>
    </main>
  )
}
