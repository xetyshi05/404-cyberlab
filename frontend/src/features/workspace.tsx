import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { BookOpen, ChevronDown, FlaskConical, LayoutDashboard, LogIn, Menu, UserRound, X } from 'lucide-react'
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { api, useAccountProgress, useCatalog, useUser } from '../api'
import { Brand, ErrorState, Loading } from '../components/common'
import { Button } from '../components/ui/button'
import { emptyProgress, guestAttempt, type Attempt, type Progress, type Result, type Submission } from '../model'
import { Academy, Lesson, MissionList } from './library'
import { Dashboard, Profile } from './progress'
import { GamePage, MissionPage, QuizPage } from './training'

const storageKey = 'cyberlab.guest.v1'
function readGuest(): Progress {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (data && Array.isArray(data.history) && Array.isArray(data.completed) && data.best && Number.isFinite(data.xp)) return data
  } catch { /* Storage can be disabled or cleared. */ }
  return emptyProgress
}
const navigation = [
  { to: '/dashboard', label: 'Обзор', Icon: LayoutDashboard },
  { to: '/academy', label: 'Академия', Icon: BookOpen },
  { to: '/missions', label: 'Тренажёры', Icon: FlaskConical },
  { to: '/profile', label: 'Личный кабинет', Icon: UserRound },
]
export function Workspace({ themeControl }: { themeControl: React.ReactNode }) {
  const catalogQuery = useCatalog()
  const userQuery = useUser()
  const accountProgress = useAccountProgress(userQuery.data)
  const [guest, setGuest] = useState(readGuest)
  const [storageError, setStorageError] = useState(false)
  const [menu, setMenu] = useState(false)
  const client = useQueryClient()
  const location = useLocation()
  const user = userQuery.data
  const catalog = catalogQuery.data
  const progress = user ? accountProgress.data : guest
  const section = navigation.find(item => location.pathname.startsWith(item.to))

  async function submit(submission: Submission): Promise<Attempt> {
    if (user) {
      const attempt = await api<Attempt>('/attempts', 'POST', submission)
      await client.invalidateQueries({ queryKey: ['progress', user.id] })
      return attempt
    }
    const result = await api<Result>('/guest/grade', 'POST', submission)
    const { attempt, next } = guestAttempt(readGuest().total ? readGuest() : guest, result, catalog!)
    try { localStorage.setItem(storageKey, JSON.stringify(next)) } catch { setStorageError(true) }
    setGuest(next)
    return attempt
  }

  return <div className="workspace">
    <aside className={`sidebar ${menu ? 'sidebar-open' : ''}`} aria-label="Навигация по лаборатории">
      <div className="sidebar-brand"><Brand /><Button variant="ghost" className="icon-button mobile-close" aria-label="Закрыть меню" onClick={() => setMenu(false)}><X size={20} /></Button></div>
      <div className="sidebar-label">Лаборатория</div>
      <nav>{navigation.map(({ to, label, Icon }) => <NavLink to={to} key={to} onClick={() => setMenu(false)}><Icon size={19} /><span>{label}</span></NavLink>)}</nav>
      <Link to={user ? '/profile' : '/auth'} onClick={() => setMenu(false)} className="sidebar-user">
        <span className="avatar">{user ? user.name.slice(0, 1).toUpperCase() : <UserRound size={17} />}</span>
        <span><b>{user?.name ?? 'Гость'}</b><small>{user?.demo ? 'Демо-аккаунт' : user ? 'Ваш профиль' : 'Войти в аккаунт'}</small></span>
        <ChevronDown size={15} />
      </Link>
    </aside>
    {menu && <button className="menu-scrim" aria-label="Закрыть меню" onClick={() => setMenu(false)} />}
    <div className="workspace-body">
      <header className="workspace-header"><div><Button variant="ghost" className="icon-button mobile-menu" aria-label="Открыть меню" aria-expanded={menu} onClick={() => setMenu(value => !value)}><Menu size={21} /></Button><span>{section?.label ?? 'Лаборатория'}</span></div>
        <div>{themeControl}{!user && <Button asChild variant="secondary"><Link to="/auth"><LogIn size={16} /> Войти</Link></Button>}</div></header>
      <main className="workspace-content" id="main">
        {storageError && <p className="inline-alert" role="status">Браузер ограничил хранилище. Гостевой прогресс доступен до обновления страницы.</p>}
        {catalogQuery.isError || userQuery.isError || accountProgress.isError
          ? <ErrorState retry={() => { void catalogQuery.refetch(); void userQuery.refetch(); if (user) void accountProgress.refetch() }} />
          : !catalog || !progress || userQuery.isPending ? <Loading /> : <Routes>
            <Route path="/dashboard" element={<Dashboard catalog={catalog} progress={progress} user={user} />} />
            <Route path="/academy" element={<Academy catalog={catalog} progress={progress} />} />
            <Route path="/academy/:id" element={<Lesson catalog={catalog} progress={progress} />} />
            <Route path="/academy/:id/games/:gameId" element={<GamePage catalog={catalog} submit={submit} />} />
            <Route path="/academy/:id/quiz" element={<QuizPage catalog={catalog} submit={submit} />} />
            <Route path="/missions" element={<MissionList catalog={catalog} progress={progress} />} />
            <Route path="/missions/:id" element={<MissionPage catalog={catalog} progress={progress} submit={submit} />} />
            <Route path="/profile" element={<Profile catalog={catalog} progress={progress} user={user} />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>}
      </main>
    </div>
  </div>
}
