import { ArrowRight, BookOpen, Check, ChevronRight, Eye, KeyRound, Mail, MessageSquare, ScanLine, ShieldCheck, Smartphone, TriangleAlert, Wifi } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ComicArt } from './comic'
import { Button } from './ui/button'
import type { Mechanic, Module } from '../model'

export const topicIcons = { key: KeyRound, mail: Mail, eye: Eye, wifi: Wifi }
export const mechanicIcons = { mail: Mail, chat: MessageSquare, password: KeyRound, privacy: Smartphone, spot: ScanLine }
export const mechanicNames: Record<Mechanic, string> = {
  mail: 'Почта', chat: 'Диалог', password: 'Пароль', privacy: 'Приватность', spot: 'Поиск признаков',
}

export function Brand() {
  return <Link to="/" className="brand" aria-label="404 CyberLab, главная">
    <img alt="" src="/mark.svg" /><span><b>404</b> CyberLab</span>
  </Link>
}
export function Loading() {
  return <div className="state" role="status"><ComicArt scene="loading" className="error-comic" eager /><span className="spinner" /> Загрузка лаборатории…</div>
}
export function ErrorState({ retry, text = 'Не удалось загрузить данные.' }: { retry?: () => void; text?: string }) {
  return <div className="state" role="alert"><ComicArt scene="outage" className="error-comic" /><TriangleAlert size={24} /><p>{text}</p>
    {retry && <Button variant="secondary" onClick={retry}>Повторить</Button>}</div>
}
export function PageTitle({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <header className="page-title"><div className="overline">{eyebrow}</div><h1>{title}</h1><p>{description}</p></header>
}
export function Crumb({ to, label, title }: { to: string; label: string; title: string }) {
  return <nav className="breadcrumb" aria-label="Путь"><Link to={to}>{label}</Link><ChevronRight size={14} /><span>{title}</span></nav>
}
export function Bar({ value, label }: { value: number; label: string }) {
  return <div className="bar" role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
    <span style={{ width: `${value}%` }} /></div>
}
export function ModuleTile({ module, count, completed }: { module: Pick<Module, 'id' | 'icon' | 'color' | 'title' | 'subtitle'>; count?: number; completed?: number }) {
  const Icon = topicIcons[module.icon as keyof typeof topicIcons] ?? BookOpen
  return <Link className={`module-tile tone-${module.color}`} to={`/academy/${module.id}`}>
    <div className="tile-top"><span className="icon-tile"><Icon size={22} /></span><ArrowRight size={19} className="tile-arrow" /></div>
    <h3>{module.title}</h3><p>{module.subtitle}</p>
    {count !== undefined && completed !== undefined && <div className="tile-progress">
      <Bar value={completed * 100 / count} label="Прогресс темы" />
      <span>{completed === count ? <><Check size={14} /> Пройдено</> : `${completed} из ${count}`}</span>
    </div>}
  </Link>
}
export function EmptyState({ children }: { children: React.ReactNode }) {
  return <div className="empty"><ShieldCheck size={28} /><p>{children}</p></div>
}
