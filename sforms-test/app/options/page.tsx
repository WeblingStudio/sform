'use client'

import Link from 'next/link'
import {
  Form, Honeypot, SelectInput, RadioInput, CheckboxInput, Button, ErrorList,
  useFormState, oneOf, subsetOf, requireAtLeastOne,
} from '@webling/sform'
import type { FormErrorsConfig, OptionItem } from '@webling/sform'
import '@webling/sform/styles'

const COUNTRY_OPTIONS: OptionItem[] = [
  { label: 'United States', value: 'us' },
  { label: 'Canada', value: 'ca' },
  { label: 'Mexico', value: 'mx' },
  { label: 'United Kingdom', value: 'uk' },
]

const PLAN_OPTIONS: OptionItem[] = [
  { label: 'Free', value: 'free' },
  { label: 'Pro — $9/mo', value: 'pro' },
  { label: 'Team — $29/mo', value: 'team' },
]

const INTEREST_OPTIONS: OptionItem[] = [
  { label: 'Product updates', value: 'updates' },
  { label: 'Newsletter', value: 'newsletter' },
  { label: 'Promotions', value: 'promotions' },
  { label: 'Security alerts', value: 'security' },
]

const errorsConfig = {
  country: [{ label: 'Country is required', validate: oneOf(COUNTRY_OPTIONS, 'Select a valid country.') }],
  plan: [{ label: 'Plan is required', validate: oneOf(PLAN_OPTIONS, 'Select a valid plan.') }],
  interests: [
    { label: 'Select at least one interest', validate: requireAtLeastOne('Select at least one interest.') },
    { label: 'Invalid interest value', validate: subsetOf(INTEREST_OPTIONS) },
  ],
  terms: [{ label: 'You must accept the terms of service', validate: requireAtLeastOne('You must accept the terms of service.') }],
} satisfies FormErrorsConfig

export default function OptionsPage() {
  const formState = useFormState()

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-12">
      <div className="mx-auto max-w-lg">
        <Link href="/" className="text-xs text-indigo-600 hover:underline mb-6 inline-block">← Back</Link>
        <h1 className="text-xl font-bold text-gray-900 mb-1">Option Inputs</h1>
        <p className="text-xs text-gray-500 mb-6">
          SelectInput, RadioInput, CheckboxInput (single + group). Validated with oneOf, subsetOf, requireAtLeastOne.
          Option values are encrypted in the DOM — inspect elements to verify.
        </p>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <Form
            formState={formState}
            errorsConfig={errorsConfig}
            inlineMode="blur"
            onSubmit={(e, security) => {
              console.log('[CLIENT] [options] Form submitted:', formState.values)
              console.log('[CLIENT] [options] Security info:', security)

              fetch('/api/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...security.csrfHeaders },
                body: JSON.stringify({ formId: 'options', values: formState.values }),
              }).then((r) => r.json()).then((res) => {
                console.log('[CLIENT] [options] Server response:', res)
              })
            }}
          >
            <ErrorList heading="Please fix the following errors:" />
            <Honeypot />
            <SelectInput
              id="country"
              label="Country"
              options={COUNTRY_OPTIONS}
              placeholder="Select a country"
              required
              onChange={(e) => console.log('[CLIENT] [options] country changed (DOM value — may be a token):', e.currentTarget.value)}
            />
            <RadioInput
              id="plan"
              legend="Billing plan"
              options={PLAN_OPTIONS}
              required
              onChange={(e) => console.log('[CLIENT] [options] plan changed (DOM value — may be a token):', e.currentTarget.value)}
            />
            <CheckboxInput
              id="interests"
              legend="Email interests"
              options={INTEREST_OPTIONS}
              onChange={(selected) => console.log('[CLIENT] [options] interests changed (real values):', selected)}
            />
            <CheckboxInput
              id="terms"
              label={<>I accept the <a href="#" className="underline text-indigo-600">terms of service</a></>}
              required
              onChange={(e) => console.log('[CLIENT] [options] terms changed:', e.currentTarget.checked)}
            />

            <div className="text-xs text-gray-400 bg-gray-50 rounded px-3 py-2 font-mono">
              formState.values: {JSON.stringify(formState.values)}
            </div>

            <Button type="submit">Continue</Button>
          </Form>
        </div>
      </div>
    </main>
  )
}
