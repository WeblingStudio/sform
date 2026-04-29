# Secure Form (sform)

## Contents
- [Purpose](#purpose)
- [Features](#features)
- [Installation](#installation)
- [Usage](#usage)
  - [Inputs](#inputs)
  - [Layout](#layout)
- [Examples](#examples)
- [Contributions](#contributions)
- [License](#license)

## Purpose
sforms is a React component library that acts as a frontend security layer for web forms. It detects and blocks common attack vectors (such as bots, scrapers, spammers, and programmatic submissions) before reaching the server, while also handling user input validation and structured error display.

Every feature is designed to raise the cost of abuse without adding friction for legitimate users. The components are drop-in replacements for standard HTML inputs and compose naturally with existing form logic.

These solutions are not a guarantee against all user or bot abuse, but they make it significantly more difficult. sforms is one layer of defense and should be combined with server-side validation, rate limiting, and other backend safeguards.

You do not need to be totally secure, just more secure than the last person.

## Features
**Security**
- Honeypot fields that silently reject bot submissions
- User interaction checks that verify a human initiated the form session
- Programmatic input speed detection to flag bots typing at machine speed
- Encrypted `value` attributes on select/radio options to prevent option scraping
- Expost dropdown options to DOM only if triggered by physical means
- CSRF token handling via request headers on submission
- Spam-click prevention on action and submit buttons

**Validation**
- Built-in required field enforcement
- Custom per-field validation rules via `FormErrorsConfig`
- Inline error display beneath each field
- Aggregated error list with scroll-to-field anchor links

**Layout & UX**
- Multi-page form support with page-by-page rendering
- Visual progress bar and step indicator
- Column grid and section grouping layout helpers
- Nested sub-form support for repeated field groups
- Full TypeScript support

## Installation
### NPM Package
`npm i @webling/sforms`
`pnpm add @webling/sforms`

### Github
```bash
git clone https://github.com/weblingstudio/sforms.git
cd sforms
npm install
```

## Usage
### Inputs

| Component | Description |
|-----------|-------------|
| `<Form>` | Root form wrapper. Manages security context, validation, and submission. |
| `<Honeypot>` | Invisible honeypot fields that block automated bot submissions. |
| `<TextInput>` | Standard text field. Supports `type="email"`, `type="phone"`, etc. |
| `<CheckboxInput>` | Single checkbox for boolean values. |
| `<RadioInput>` | Radio button group for selecting one option from a set. |
| `<SelectInput>` | Dropdown select with encrypted option values to prevent scraping. |
| `<DateInput>` | Date picker input. |
| `<Button>` | Submit or action button with built-in spam-click prevention. |

#### Form props
| Prop | Type | Description |
|------|------|-------------|
| `onSubmit` | `(data) => void` | Handler called with validated, sanitized form data on secure submission. |
| `errors` | `FormErrorsConfig` | Optional custom validation error rules per field. |
| `className` | `string` | Optional CSS class applied to the form element. |

#### Common input props
| Prop | Type | Description |
|------|------|-------------|
| `id` | `string` | Field identifier, used as the data key and for label association. |
| `label` | `string` | Visible label text. |
| `required` | `boolean` | Marks the field as required; enforced on submission. |
| `onChange` | `(val: string) => void` | Optional change handler for controlled usage. |
| `className` | `string` | Optional CSS class applied to the input wrapper. |

#### SelectInput props
| Prop | Type | Description |
|------|------|-------------|
| `options` | `{ label: string; value: string }[]` | List of options. Dropdown is displayed only with user interactions, and values are encrypted at render time. |

### Layout

| Component | Description |
|-----------|-------------|
| `<FormPage>` | Wraps a step in a multi-page form. Renders one page at a time and drives the progress state. |
| `<FormSection>` | Groups related fields within a page with an optional heading. |
| `<FormColumns>` | Arranges child inputs in a responsive column grid. |
| `<NestedForm>` | Embeds a sub-form within a parent form, useful for repeated field groups. |
| `<ProgressBar>` | Displays overall multi-page form progress as a bar. |
| `<ProgressNode>` | Individual step indicator node used inside a progress tracker. |
| `<ProgressState>` | Renders the full step-by-step progress indicator using `ProgressNode` items. |
| `<ErrorList>` | Aggregated list of all current form validation errors, typically placed at the top of a form. |
| `<InlineError>` | Per-field inline error message rendered beneath an input. |
| `<ErrorRefLink>` | Anchor link inside `ErrorList` that scrolls to the offending field. |

#### FormPage props
| Prop | Type | Description |
|------|------|-------------|
| `title` | `string` | Page heading displayed to the user. |
| `description` | `string` | Optional subtitle or instruction text for the page. |
| `className` | `string` | Optional CSS class applied to the page wrapper. |

## Examples
Simple Form
```tsx
import { Form, Honeypot, TextInput } from @webling/sform

<Form
    onSubmit={handleSubmit}
>
    <Honeypot />
    <TextInput id='firstname' label='First Name' required />
    <TextInput id='lastname' label='Last Name' required />
    <TextInput id='email' label='Email' />
</Form>
```

Custom Validation
```tsx
import { Form, Honeypot, TextInput } from @webling/sform
import type { FormErrorsConfig } from @webling/sform

const ERROR_LIST = {
    firstname: [
        { label: "exceeds max length (50)", callback: (val) => val.length > 50 }
    ],
    lastname: [
        { label: "exceeds max length (50)", callback: (val) => val.length > 50 }
    ],
    email: [
        { label: "has invalid pattern", callback: (val) => (EMAIL_REGEX as RegExp).test(val) }
    ]
} satisfies FormErrorsConfig

<Form
    onSubmit={handleSubmit}
>
    <Honeypot />
    <TextInput id='firstname' label='First Name' onChange={handleChange} required />
    <TextInput id='lastname' label='Last Name' onChange={handleChange} required />
    <TextInput id='email' label='Email' onChange={handleChange} />
</Form>
```

Multi-page
```tsx
import { Form, Honeypot, DateInput, TextInput } from @webling/sform

<Form
    onSubmit={handleSubmit}
>
    <Honeypot />

    <FormPage
        title="Applicant Information"
        description="Tell us who you are"
        className=""
    >
        <TextInput id='firstname' label='First Name' required />
        <TextInput id='lastname' label='Last Name' required />
        <DateInput id='dob' label='Date of Birth' />
    </FormPage>

    <FormPage
        title="Contact Information"
        description="Tell us how to contact you"
        className=""
    >
        <TextInput id='email' label='Email' type='email' />
        <TextInput id='phone' type='phone' />
        <SelectInput
            id='contact-preference'
            label='Contact Preference'
            options={[
                { label: 'Phone', value: 'phone' },
                { label: 'Email', value: 'email' }
            ]}
        />
    </FormPage>
</Form>
```

## Contributions
Bug reports and pull requests are welcome. Please open an issue first to discuss any significant changes.

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Commit your changes (`git commit -m 'Add my feature'`)
4. Push to the branch (`git push origin feature/my-feature`)
5. Open a pull request

## License
MIT