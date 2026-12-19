import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowRight, FlaskConical, ShieldCheck } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api, errorMessage } from '../api'
import { Brand } from '../components/common'
import { Button } from '../components/ui/button'
import type { User } from '../model'

export function AuthPage({ themeControl }: { themeControl: React.ReactNode }) {
  const [params, setParams] = useSearchParams()
  const register = params.get('mode') === 'register'
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const client = useQueryClient()
  const navigate = useNavigate()

  async function authenticate(kind: string, body?: unknown) {
    setPending(true)
    setMessage('')
    try {
      const user = await api<User>(`/auth/${kind}`, 'POST', body)
      client.removeQueries({ queryKey: ['progress'] })
      client.setQueryData(['user'], user)
      navigate('/dashboard', { replace: true })
    } catch (error) { setMessage(errorMessage(error)) }
    finally { setPending(false) }
  }
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget).entries())
    void authenticate(register ? 'register' : 'login', fields)
  }

  return <div className="auth-page"><header className="landing-width auth-header"><Brand />{themeControl}</header>
    <main id="main" className="auth-layout">
      <section className="auth-art"><span className="icon-tile"><ShieldCheck size={36} /></span><h2>Ваш путь в<br />404 CyberLab</h2>
        <p>Практика, тесты и прогресс по четырём темам цифровой безопасности.</p></section>
      <section className="auth-card"><div className="overline">404 CyberLab</div>
        <h1>{register ? 'Создать аккаунт' : 'Войти в лабораторию'}</h1>
        <div className="auth-tabs"><button type="button" aria-pressed={!register} onClick={() => { setMessage(''); setParams({}) }}>Вход</button>
          <button type="button" aria-pressed={register} onClick={() => { setMessage(''); setParams({ mode: 'register' }) }}>Регистрация</button></div>
        <form onSubmit={submit} key={String(register)}>
          {register && <label className="field">Имя<input name="name" required minLength={2} maxLength={64} autoComplete="nickname" /></label>}
          <label className="field">Электронная почта<input type="email" name="email" required maxLength={254} autoComplete="email" /></label>
          <label className="field">Пароль<input type="password" name="password" required minLength={register ? 12 : 1}
            maxLength={128} autoComplete={register ? 'new-password' : 'current-password'} /></label>
          {register && <small className="muted">Используйте уникальный пароль из 12 символов или больше.</small>}
          {message && <p role="alert" className="inline-alert">{message}</p>}
          <Button type="submit" disabled={pending}>{pending ? 'Загрузка…' : register ? 'Создать аккаунт' : 'Войти'} <ArrowRight size={17} /></Button>
        </form>
        <div className="auth-options"><Button variant="secondary" disabled={pending} onClick={() => void authenticate('demo')}><FlaskConical size={17} /> Демо-аккаунт</Button>
          <Button variant="ghost" asChild><Link to="/dashboard">Продолжить как гость</Link></Button></div>
      </section>
    </main>
  </div>
}
