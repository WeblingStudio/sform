'use client'

import React from 'react'
import Link from 'next/link'
import { Form, Honeypot, TextInput, Button } from '@webling/sform'

export default function SimplePage() {
  const [isLoading, setIsLoading] = React.useState(false)
  return (
    <main className="min-h-screen bg-gray-50 px-6 py-12">
      <div className="mx-auto max-w-lg">
        <Link href="/" className="text-xs text-indigo-600 hover:underline mb-6 inline-block">← Back</Link>
        <h1 className="text-xl font-bold text-gray-900 mb-1">Simple Form</h1>
        <p className="text-xs text-gray-500 mb-6">
          Uncontrolled. Changes logged via per-field onChange. Submissions logged to console (client) and server terminal.
        </p>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <Form
            onSubmit={(e, security) => {
              setIsLoading(true)
              e.preventDefault()
              const data = Object.fromEntries(new FormData(e.currentTarget))
              console.log('[CLIENT] [simple] Form submitted:', data)
              console.log('[CLIENT] [simple] Security info:', security)

              fetch('/api/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...security.csrfHeaders },
                body: JSON.stringify({ formId: 'simple', values: data }),
              }).then((r) => r.json()).then((res) => {
                console.log('[CLIENT] [simple] Server response:', res)
              }).finally(() => setIsLoading(false))
            }}
          >
            <Honeypot />
            <TextInput
              id="name"
              label="Full name"
              placeholder="Jane Smith"
              required
              onChange={(e) => console.log('[CLIENT] [simple] name changed:', e.currentTarget.value)}
            />
            <TextInput
              id="email"
              label="Email"
              type="email"
              placeholder="jane@example.com"
              required
              onChange={(e) => console.log('[CLIENT] [simple] email changed:', e.currentTarget.value)}
            />
            <TextInput
              id="message"
              label="Message"
              placeholder="Your message…"
              required
              onChange={(e) => console.log('[CLIENT] [simple] message changed:', e.currentTarget.value)}
            />
            <Button
              type="submit"
              isLoading={isLoading}
              onSpamClick={(clickCount) => console.log('[CLIENT] [simple] spam click detected:', clickCount)}
            >
              Send message
            </Button>
          </Form>
        </div>
      </div>
    </main>
  )
}
