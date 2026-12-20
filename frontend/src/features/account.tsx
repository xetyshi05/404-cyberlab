import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { KeyRound, LogOut, Mail, ShieldCheck } from 'lucide-react'
import { api, errorMessage } from '../api'
import { PageComic } from '../components/comic'
import { Button } from '../components/ui/button'
import type { User } from '../model'

type SessionInfo = { id: string; current: boolean; created: number; expires: number }

function useSecurityForms() {
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const client = useQueryClient()
  async function submit(path: string, body: unknown, success: string) {
    setPending(true); setMessage(''); setError('')
    try {
      await api(path, 'PATCH', body)
      setMessage(success)
      return true
    } catch (caught) { setError(errorMessage(caught)); return false }
    finally { setPending(false) }
  }
  return { pending, message, error, client, submit }
}

function PasswordForm({ user, demo }: { user: User; demo: boolean }) {
  const { pending, message, error, client, submit } = useSecurityForms()
  const hasPassword = !demo
  if (!hasPassword) return null
  async function change(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget).entries())
    if (await submit('/me/password', fields, 'Пароль обновлён. Другие сессии завершены.')) {
      ;(event.target as HTMLFormElement).reset()
      client.invalidateQueries({ queryKey: ['sessions', user.id] })
    }
  }
  return <form onSubmit={change} className="security-form">
    <h3><KeyRound size={16} /> Смена пароля</h3>
    <label className="field">Текущий пароль<input type="password" name="current_password" required autoComplete="current-password" /></label>
    <label className="field">Новый пароль<input type="password" name="new_password" required minLength={12} maxLength={128} autoComplete="new-password" /></label>
    <small className="muted">Минимум 12 символов, не из списка распространённых.</small>
    {message && <p role="status" className="status-good">{message}</p>}
    {error && <p role="alert" className="inline-alert">{error}</p>}
    <Button type="submit" disabled={pending}>Сменить пароль</Button>
  </form>
}

function EmailForm({ demo }: { demo: boolean }) {
  const { pending, message, error, client, submit } = useSecurityForms()
  if (demo) return null
  async function change(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget).entries())
    if (await submit('/me/email', fields, 'Адрес электронной почты обновлён.')) {
      const current = client.getQueryData<User>(['user'])
      if (current) client.setQueryData(['user'], { ...current, email: String(fields.email) })
      ;(event.target as HTMLFormElement).reset()
    }
  }
  return <form onSubmit={change} className="security-form">
    <h3><Mail size={16} /> Смена почты</h3>
    <label className="field">Новая почта<input type="email" name="email" required maxLength={254} autoComplete="email" /></label>
    <label className="field">Текущий пароль<input type="password" name="current_password" required autoComplete="current-password" /></label>
    {message && <p role="status" className="status-good">{message}</p>}
    {error && <p role="alert" className="inline-alert">{error}</p>}
    <Button type="submit" disabled={pending}>Сменить почту</Button>
  </form>
}

function Sessions({ user, demo }: { user: User; demo: boolean }) {
  const client = useQueryClient()
  const sessions = useQuery({
    queryKey: ['sessions', user.id],
    queryFn: () => api<SessionInfo[]>('/me/sessions'),
    enabled: !demo,
  })
  async function revoke(id: string) {
    await api(`/me/sessions/${id}`, 'DELETE')
    await client.invalidateQueries({ queryKey: ['sessions', user.id] })
    client.setQueryData(['user'], null)
    client.removeQueries({ queryKey: ['progress'] })
  }
  if (demo) return null
  const rows = sessions.data ?? []
  const format = new Intl.DateTimeFormat('ru', { dateStyle: 'medium', timeStyle: 'short' })
  return <div className="security-sessions">
    <h3><ShieldCheck size={16} /> Активные сессии</h3>
    {sessions.isError ? <p role="alert" className="inline-alert">{errorMessage(sessions.error)}</p>
      : rows.length === 0 ? <p className="muted">Нет активных сессий.</p>
        : <ul>{rows.map(item => <li key={item.id}>
            <span>{item.current ? 'Текущая сессия' : format.format(new Date(item.created * 1000))}</span>
            {!item.current && <Button variant="secondary" onClick={() => void revoke(item.id)}>Завершить <LogOut size={14} /></Button>}
          </li>)}</ul>}
  </div>
}

export function SecurityPanel({ user }: { user: User }) {
  return <section className="panel account-panel">
    <div className="panel-heading"><h2>Безопасность</h2></div>
    <PageComic scene="security" className="security-comic" />
    <PasswordForm user={user} demo={user.demo} />
    <EmailForm demo={user.demo} />
    <Sessions user={user} demo={user.demo} />
  </section>
}
