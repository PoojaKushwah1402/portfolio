'use client'

import { useRef, useState, type FormEvent } from 'react'
import { contact } from '../content'
import ContactIcon from './ContactIcon'

type Status = 'idle' | 'sending' | 'sent' | 'invalid' | 'error'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const HINTS: Record<Status, string> = {
  idle: 'Lands straight in my Slack.',
  sending: 'Sending...',
  sent: 'Got it, thanks! I will get back to you soon.',
  invalid: 'That email does not look right. Please check it, or leave it empty.',
  error: 'Something went wrong on my side. Please email me at pookus7790@gmail.com instead.',
}
const LABELS: Record<Status, string> = { idle: 'Send', sending: 'Sending...', sent: 'Sent', invalid: 'Send', error: 'Retry' }

/** Posts to the Cloudflare Pages Function at /api/contact, which relays the message to Slack. */
const postMessage = async (payload: { message: string; email: string; company: string }): Promise<Status> => {
  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (response.ok) return 'sent'
    const { error } = (await response.json().catch(() => ({}))) as { error?: string }
    return error === 'invalid_email' ? 'invalid' : 'error'
  } catch {
    return 'error'
  }
}

export default function MessageForm() {
  const [message, setMessage] = useState('')
  const [email, setEmail] = useState('')
  const [company, setCompany] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const messageField = useRef<HTMLTextAreaElement>(null)
  const emailField = useRef<HTMLInputElement>(null)
  const sending = status === 'sending'

  const rejectEmail = () => {
    setStatus('invalid')
    emailField.current?.focus()
  }

  const send = async (event: FormEvent) => {
    event.preventDefault()
    if (sending) return
    if (!message.trim()) return messageField.current?.focus()
    const address = email.trim()
    if (address && !EMAIL_PATTERN.test(address)) return rejectEmail()
    setStatus('sending')
    const result = await postMessage({ message: message.trim(), email: address, company })
    if (result === 'invalid') return rejectEmail()
    setStatus(result)
    if (result === 'sent') {
      setMessage('')
      setEmail('')
    }
  }

  const edit = (set: (value: string) => void) => (event: { target: { value: string } }) => {
    set(event.target.value)
    setStatus('idle')
  }

  return (
    <form noValidate data-state={status} onSubmit={send}>
      <p className="top">
        <label htmlFor="message">{contact.form.title}</label>
        <span>{contact.form.by}</span>
      </p>
      <div className="composer">
        <textarea
          ref={messageField}
          id="message"
          name="message"
          rows={3}
          maxLength={2000}
          placeholder={contact.form.message}
          aria-describedby="hint"
          value={message}
          readOnly={sending}
          onChange={edit(setMessage)}
        />
        <div className="reply">
          <ContactIcon name="Email" />
          <input
            ref={emailField}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={200}
            placeholder={contact.form.email}
            aria-label={contact.form.email}
            aria-describedby="hint"
            aria-invalid={status === 'invalid' || undefined}
            value={email}
            readOnly={sending}
            onChange={edit(setEmail)}
          />
          <button type="submit" disabled={sending}>{LABELS[status]}</button>
        </div>
      </div>
      {/* honeypot: hidden from people, filled by bots */}
      <input className="trap" name="company" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={company} onChange={(event) => setCompany(event.target.value)} />
      <p className="hint" id="hint" role="status"><span>{HINTS[status]}</span></p>
    </form>
  )
}
