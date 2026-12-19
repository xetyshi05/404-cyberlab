import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Award, BookOpen, Check, CircleCheck, Crosshair, FlaskConical, Gauge, Lock, ShieldCheck, Sparkles, Target, Trophy, Zap } from 'lucide-react'
import { Bar as ChartBar, BarChart, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import { Link } from 'react-router-dom'
import { api, errorMessage } from '../api'
import { Bar, EmptyState, ModuleTile, PageTitle } from '../components/common'
import { MascotGuide, MascotPortrait } from '../components/mascots'
import { Button } from '../components/ui/button'
import { activityIds, activityPath, levelFor, type Catalog, type Progress, type User } from '../model'

type ProgressProps = { catalog: Catalog; progress: Progress; user?: User | null }

function recommendations(catalog: Catalog, progress: Progress) {
  function skill(id: string) {
    const ids = activityIds(catalog, id)
    return ids.reduce((score, itemId) => score + (progress.best[itemId] ?? 0), 0) / ids.length
  }
  const modules = [...catalog.modules].sort((a, b) => skill(a.id) - skill(b.id))
  for (const module of modules) {
    const game = catalog.games.find(item => item.module === module.id && !progress.completed.includes(item.id))
    if (game) return { title: game.title, description: game.setup, to: activityPath(game.id, module.id) }
    const mission = catalog.missions.find(item => item.module === module.id && item.unlock <= progress.xp && !progress.completed.includes(item.id))
    if (mission) return { title: mission.title, description: module.subtitle, to: `/missions/${mission.id}` }
    if (!progress.completed.includes(`quiz-${module.id}`)) {
      return { title: `Итоговый тест · ${module.title}`, description: 'Проверьте знания после работы с теорией и практикой.', to: `/academy/${module.id}/quiz` }
    }
  }
  return { title: 'Все активности пройдены', description: 'Вернитесь в академию, чтобы повторить материал.', to: '/academy' }
}

function Skills({ catalog, progress }: Pick<ProgressProps, 'catalog' | 'progress'>) {
  const skillRows = catalog.modules.map(module => {
    const ids = activityIds(catalog, module.id)
    return { label: module.title, value: Math.round(ids.reduce((sum, id) => sum + (progress.best[id] ?? 0), 0) * 100 / ids.length) }
  })
  return <section className="panel skill-panel"><div className="panel-heading"><h2><Crosshair size={19} /> Карта компетенций</h2></div>
    <ul className="skill-values">{skillRows.map(row => <li key={row.label}><span>{row.label}</span><b>{row.value}%</b></li>)}</ul>
    <div className="skill-chart" aria-hidden="true"><ResponsiveContainer width="100%" height={112}>
      <BarChart data={skillRows} layout="vertical" margin={{ top: 0, bottom: 0, left: 0, right: 0 }} barCategoryGap={16}>
        <XAxis type="number" hide domain={[0, 100]} /><YAxis type="category" dataKey="label" hide />
        <ChartBar dataKey="value" fill="var(--accent)" background={{ fill: 'var(--border)' }} radius={4} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer></div>
    <p className="muted chart-note">Лучшие результаты по активностям каждой темы.</p></section>
}
function Achievements({ catalog, progress }: Pick<ProgressProps, 'catalog' | 'progress'>) {
  const icons = [Sparkles, ShieldCheck, Lock, Target, Crosshair, Trophy]
  return <section className="panel"><div className="panel-heading"><h2><Award size={19} /> Достижения</h2><span className="tag">{progress.achievements.length} / {catalog.achievements.length}</span></div>
    <div className="achievement-list">{catalog.achievements.map((achievement, index) => {
      const unlocked = progress.achievements.includes(achievement.id)
      const Icon = icons[index % icons.length]
      return <div key={achievement.id} className={unlocked ? 'achievement unlocked' : 'achievement'}>
        <span className="icon-tile"><Icon size={18} /></span><div><h3>{achievement.title}</h3><p>{achievement.description}</p></div>
        {unlocked ? <Check size={17} className="good-icon" aria-label="Получено" /> : <Lock size={15} aria-label="Закрыто" />}
      </div>
    })}</div></section>
}
function Stats({ progress, catalog }: Pick<ProgressProps, 'progress' | 'catalog'>) {
  const level = levelFor(progress.xp)
  const total = catalog.missions.length + catalog.modules.length + catalog.games.length
  const overall = Math.round(progress.completed.length * 100 / total)
  const items = [
    { label: 'Уровень', value: level.number, detail: level.title, Icon: ShieldCheck, tone: 'violet' },
    { label: 'Набрано XP', value: progress.xp, detail: level.next ? `${level.next - progress.xp} XP до нового уровня` : 'Максимальный уровень', Icon: Zap, tone: 'gold' },
    { label: 'Общий прогресс', value: `${overall}%`, detail: `${progress.completed.length} из ${total} активностей`, Icon: Gauge, tone: 'blue' },
    { label: 'Правильные ответы', value: progress.total ? `${Math.round(progress.correct * 100 / progress.total)}%` : '—', detail: `${progress.correct} из ${progress.total} решений`, Icon: CircleCheck, tone: 'mint' },
  ]
  return <div className="stats-grid">{items.map(({ label, value, detail, Icon, tone }) => <article className={`panel stat tone-${tone}`} key={label}>
    <span className="icon-tile"><Icon size={18} /></span><div><p>{label}</p><strong>{value}</strong><small>{detail}</small></div>
  </article>)}</div>
}
function Recommendation({ catalog, progress }: Pick<ProgressProps, 'catalog' | 'progress'>) {
  const next = recommendations(catalog, progress)
  return <section className="recommendation"><div><div className="overline"><FlaskConical size={15} /> Следующий шаг</div>
    <h2>{next.title}</h2><p>{next.description}</p><Button asChild><Link to={next.to}>Продолжить обучение <ArrowRight size={17} /></Link></Button>
  </div><div className="recommendation-art mascot-recommendation" aria-hidden="true"><MascotPortrait id="lira" /></div></section>
}
function History({ progress, testsOnly = false }: { progress: Progress; testsOnly?: boolean }) {
  const rows = testsOnly ? progress.history.filter(item => item.result.item_id.startsWith('quiz-')) : progress.history
  return <section className="panel"><div className="panel-heading"><h2>{testsOnly ? 'Результаты тестов' : 'Последние попытки'}</h2></div>
    {rows.length ? <ul className="history">{rows.map(({ result, created }, index) => <li key={`${created}-${index}`}>
      <span className={result.passed ? 'status-good' : 'status-warning'}>{result.passed ? <CircleCheck size={18} /> : <Target size={18} />}</span>
      <Link to={activityPath(result.item_id, result.module)}>{result.title}</Link>
      <span>{result.score}/{result.total}{result.xp_awarded ? ` · +${result.xp_awarded} XP` : ''}</span>
      <time dateTime={created}>{new Intl.DateTimeFormat('ru', { dateStyle: 'short' }).format(new Date(created))}</time>
    </li>)}</ul> : <EmptyState>{testsOnly ? 'Здесь появятся результаты итоговых тестов.' : 'Здесь появится история после первой попытки.'}</EmptyState>}
  </section>
}

export function Dashboard({ catalog, progress, user }: ProgressProps) {
  return <>
    <PageTitle eyebrow="Обзор обучения" title={user ? `Привет, ${user.name}!` : 'Ваш учебный кабинет'} description="Ваш прогресс и следующие шаги в лаборатории." />
    <Recommendation catalog={catalog} progress={progress} /><Stats catalog={catalog} progress={progress} />
    <section className="content-section"><div className="section-lead"><h2>Учебные модули</h2>
      <Button variant="ghost" asChild><Link to="/academy">В академию <ArrowRight size={16} /></Link></Button></div>
      <div className="topic-grid">{catalog.modules.map(module => {
        const ids = activityIds(catalog, module.id)
        return <ModuleTile module={module} key={module.id} count={ids.length} completed={ids.filter(id => progress.completed.includes(id)).length} />
      })}</div>
    </section>
    <div className="dashboard-columns"><Skills catalog={catalog} progress={progress} /><Achievements catalog={catalog} progress={progress} /></div>
    <MascotGuide />
    <History progress={progress} />
  </>
}
function SettingsPanel({ user }: { user?: User | null }) {
  const [name, setName] = useState(user?.name ?? '')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const client = useQueryClient()
  async function save(event: React.FormEvent) {
    event.preventDefault()
    setPending(true); setMessage(''); setError('')
    try {
      client.setQueryData(['user'], await api<User>('/me', 'PATCH', { name }))
      setMessage('Имя сохранено.')
    } catch (error) { setError(errorMessage(error)) }
    finally { setPending(false) }
  }
  async function logout() {
    setPending(true); setError(''); setMessage('')
    try {
      await api('/auth/logout', 'POST')
      client.setQueryData(['user'], null)
      client.removeQueries({ queryKey: ['progress'] })
    } catch (error) { setError(errorMessage(error)) }
    finally { setPending(false) }
  }
  return <section className="panel account-panel"><div className="panel-heading"><h2>Аккаунт</h2></div>
    {user ? <><p className="muted">{user.email ?? 'Демонстрационная сессия'}</p>
      <form onSubmit={save}><label className="field">Имя<input value={name} onChange={event => setName(event.target.value)} minLength={2} maxLength={64} required /></label>
        <div className="action-row"><Button type="submit" disabled={pending || name.trim().length < 2 || name.trim() === user.name}>Сохранить</Button>
          <Button variant="secondary" disabled={pending} onClick={() => void logout()}>Выйти</Button></div></form></>
      : <><p className="muted">Гостевой прогресс хранится в этом браузере. Создайте аккаунт, чтобы сохранять новые результаты на сервере.</p>
        <Button asChild><Link to="/auth?mode=register">Создать аккаунт <ArrowRight size={17} /></Link></Button></>}
    {message && <p role="status" className="status-good">{message}</p>}
    {error && <p role="alert" className="inline-alert">{error}</p>}
  </section>
}
export function Profile({ catalog, progress, user }: ProgressProps) {
  const total = catalog.missions.length + catalog.modules.length + catalog.games.length
  return <>
    <PageTitle eyebrow="Мой профиль" title={user?.name ?? 'Личный кабинет'} description={user?.demo ? 'Демонстрационный аккаунт' : user?.email ?? 'Гостевой профиль'} />
    <Stats catalog={catalog} progress={progress} />
    <div className="dashboard-columns"><SettingsPanel key={user?.id ?? 'guest'} user={user} />
      <section className="panel"><div className="panel-heading"><h2><BookOpen size={19} /> Завершённые активности</h2></div>
        <p>{progress.completed.length} из {total}</p><Bar value={progress.completed.length * 100 / total} label="Общий учебный прогресс" />
        <ul className="completed-list">{progress.completed.map(id => <li key={id}><Check size={16} />{
          catalog.missions.find(mission => mission.id === id)?.title
          ?? catalog.games.find(game => game.id === id)?.title
          ?? `Тест · ${catalog.modules.find(module => `quiz-${module.id}` === id)?.title ?? id}`
        }</li>)}</ul></section></div>
    <Recommendation catalog={catalog} progress={progress} />
    <div className="dashboard-columns"><Skills catalog={catalog} progress={progress} /><Achievements catalog={catalog} progress={progress} /></div>
    <History progress={progress} testsOnly /><History progress={progress} />
  </>
}
