'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Form, Honeypot, TextInput, Button, useFormState } from '@webling/sform'

const MOCK_PROFILE = { name: 'Jane Smith', email: 'jane@example.com', bio: 'Software engineer.' }

export default function ControlledPage() {
  const formState = useFormState({ name: '', email: '', bio: '' })
  const [isLoading, setIsLoading] = useState(false)
  const [profileLoaded, setProfileLoaded] = useState(false)

  useEffect(() => {
    console.log('[CLIENT] [controlled] formState.values changed:', formState.values)
  }, [formState.values])

  function handleLoadProfile() {
    setProfileLoaded(false)
    setTimeout(() => {
      formState.commit(MOCK_PROFILE)
      setProfileLoaded(true)
      console.log('[CLIENT] [controlled] Profile loaded and committed:', MOCK_PROFILE)
    }, 600)
  }

  function handleReset() {
    formState.reset()
    console.log('[CLIENT] [controlled] Form reset to baseline')
  }

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-12">
      <div className="mx-auto max-w-lg">
        <Link href="/" className="text-xs text-indigo-600 hover:underline mb-6 inline-block">← Back</Link>
        <h1 className="text-xl font-bold text-gray-900 mb-1">Controlled Form (useFormState)</h1>
        <p className="text-xs text-gray-500 mb-6">
          Tracks field values, isDirty, reset(), and commit(). Watch the console for change logs.
        </p>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm space-y-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleLoadProfile}
              className="text-xs px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-md text-gray-700"
            >
              Simulate async load
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="text-xs px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-md text-gray-700"
            >
              Reset
            </button>
          </div>

          {profileLoaded && (
            <p className="text-xs text-emerald-600 bg-emerald-50 rounded px-3 py-2">
              Profile loaded via commit(). isDirty is false until you make changes.
            </p>
          )}

          <div className="text-xs text-gray-500 bg-gray-50 rounded px-3 py-2 font-mono space-y-0.5">
            <p>isDirty: <span className={formState.isDirty ? 'text-amber-600 font-semibold' : 'text-gray-400'}>{String(formState.isDirty)}</span></p>
            <p>values: {JSON.stringify(formState.values)}</p>
          </div>

          <Form
            formState={formState}
            onSubmit={(e, security) => {
              setIsLoading(true)
              console.log('[CLIENT] [controlled] Form submitted:', formState.values)
              console.log('[CLIENT] [controlled] Security info:', security)

              fetch('/api/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...security.csrfHeaders },
                body: JSON.stringify({ formId: 'controlled', values: formState.values }),
              })
                .then((r) => r.json())
                .then((res) => {
                  formState.commit(formState.values) // update baseline to current values after successful submit
                  console.log('[CLIENT] [controlled] Server response:', res)
                })
                .finally(() => setIsLoading(false))
            }}
          >
            <Honeypot />
            <TextInput id="name" label="Full name" value={formState.values.name as string} required />
            <TextInput id="email" label="Email" type="email" value={formState.values.email as string} required />
            <TextInput id="bio" label="Bio" value={formState.values.bio as string} />
            <div className="flex gap-2 pt-1">
              <Button type="submit" isLoading={isLoading}>Save changes</Button>
              <Button type="button" variant="secondary" onClick={handleReset}>Reset</Button>
            </div>
          </Form>
        </div>
      </div>
    </main>
  )
}
