'use client'

import Link from 'next/link'
import { Form, Honeypot, TextInput, Button, ErrorList } from '@webling/sform'
import type { FormErrorsConfig } from '@webling/sform'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const errorsConfig = {
  name: [
    { label: 'Name is required', validate: (v) => (v ? null : 'Name is required.') },
    { label: 'Name exceeds 50 characters', validate: (v) => (typeof v === 'string' && v.length <= 50 ? null : 'Max 50 characters.') },
  ],
  email: [
    { label: 'Email is required', validate: (v) => (v ? null : 'Email is required.') },
    { label: 'Email format is invalid', validate: (v) => (typeof v === 'string' && EMAIL_RE.test(v) ? null : 'Enter a valid email address.') },
  ],
  subject: [
    { label: 'Subject is required', validate: (v) => (v ? null : 'Subject is required.') },
  ],
  message: [
    { label: 'Message is required', validate: (v) => (v ? null : 'Message is required.') },
    { label: 'Message is too short', validate: (v) => (typeof v === 'string' && v.length >= 10 ? null : 'At least 10 characters required.') },
  ],
} satisfies FormErrorsConfig

export default function ValidationPage() {
  return (
    <main className="min-h-screen bg-gray-50 px-6 py-12">
      <div className="mx-auto max-w-lg">
        <Link href="/" className="text-xs text-indigo-600 hover:underline mb-6 inline-block">← Back</Link>
        <h1 className="text-xl font-bold text-gray-900 mb-1">Form with Validation</h1>
        <p className="text-xs text-gray-500 mb-6">
          Per-field errorsConfig, inlineMode="blur", aggregated ErrorList after first submit attempt.
        </p>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <Form
            errorsConfig={errorsConfig}
            inlineMode="blur"
            onSubmit={(e, security) => {
              const data = Object.fromEntries(new FormData(e.currentTarget))
              console.log('[CLIENT] [validation] Form submitted:', data)
              console.log('[CLIENT] [validation] Security info:', security)

              fetch('/api/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...security.csrfHeaders },
                body: JSON.stringify({ formId: 'validation', values: data }),
              }).then((r) => r.json()).then((res) => {
                console.log('[CLIENT] [validation] Server response:', res)
              })
            }}
          >
            <ErrorList heading="Please fix the following errors:" />
            <Honeypot />
            <TextInput
              id="name"
              label="Full name"
              required
              onChange={(e) => console.log('[CLIENT] [validation] name changed:', e.currentTarget.value)}
            />
            <TextInput
              id="email"
              label="Email"
              type="email"
              required
              onChange={(e) => console.log('[CLIENT] [validation] email changed:', e.currentTarget.value)}
            />
            <TextInput
              id="subject"
              label="Subject"
              required
              onChange={(e) => console.log('[CLIENT] [validation] subject changed:', e.currentTarget.value)}
            />
            <TextInput
              id="message"
              label="Message"
              required
              onChange={(e) => console.log('[CLIENT] [validation] message changed:', e.currentTarget.value)}
            />
            <Button type="submit">Submit</Button>
          </Form>
        </div>
      </div>
    </main>
  )
}
