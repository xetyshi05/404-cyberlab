import { useEffect, useRef, useState } from 'react'
import { Check, Inbox, ShieldAlert, Sparkles, X } from 'lucide-react'
import type { MiniGame, Option } from '../model'

type BoardProps = { game: MiniGame; selected: string[]; onChange: (selection: string[]) => void }

/** Requests fall from the top; clicking accepts a friend into the basket, others slip past. */
export function FriendCatchBoard({ game, selected, onChange }: BoardProps) {
  const [spawned, setSpawned] = useState(1)
  const [slipped, setSlipped] = useState<string[]>([])
  useEffect(() => {
    if (spawned > game.options.length) return
    const timer = setTimeout(() => setSpawned(value => value + 1), 650)
    return () => clearTimeout(timer)
  }, [spawned, game.options.length])
  const accepted = (id: string) => {
    if (!selected.includes(id)) onChange([...selected, id])
  }
  const falling = game.options.slice(0, spawned)
    .filter(option => !selected.includes(option.id) && !slipped.includes(option.id))
  const resolved = selected.length + slipped.length >= game.options.length
  return <div className="vg-board vg-friends">
    <div className="vg-friends-status" role="status">
      <span>Принято: {selected.length}</span>
      <span>{resolved ? 'Все запросы проверены — проверяй корзинку!' : 'Запросы летят…'}</span>
    </div>
    <div className="vg-friends-sky">
      {falling.map((option, index) => <button type="button" key={option.id}
        className="friend-card" style={{ left: `${8 + (index % 4) * 22}%`, animationDuration: `${5 + (index % 3)}s` }}
        onClick={() => accepted(option.id)} onAnimationEnd={() =>
          setSlipped(previous => previous.includes(option.id) ? previous : [...previous, option.id])}>
        <span className="friend-avatar">{option.icon}</span>
        <span>{option.label}</span>
        <small>принять в друзья</small>
      </button>)}
      <div className="friend-basket"><Inbox size={22} /> Корзинка друзей: {selected.length}</div>
    </div>
  </div>
}

/** Pick only the stickers that are safe to publish; they appear on the profile card. */
export function ProfileBuilderBoard({ game, selected, onChange }: BoardProps) {
  function toggle(id: string) {
    onChange(selected.includes(id) ? selected.filter(item => item !== id) : [...selected, id])
  }
  return <div className="vg-board vg-profile">
    <div className="profile-card">
      <div className="profile-avatar">😻</div>
      <h3>Пико-Знаток</h3>
      <div className="profile-stickers">
        {selected.length === 0 && <p className="muted">Страница пока пустая — добавь наклейки.</p>}
        {selected.map(id => {
          const option = game.options.find(item => item.id === id)!
          return <span className="profile-sticker" key={id}>{option.icon} {option.label}</span>
        })}
      </div>
    </div>
    <div className="profile-palette" aria-label="Наклейки для страницы">
      {game.options.map(option =>
        <button type="button" key={option.id} className={selected.includes(option.id) ? 'game-option is-selected' : 'game-option'}
          aria-pressed={selected.includes(option.id)} onClick={() => toggle(option.id)}>
          {selected.includes(option.id) ? <Check size={18} /> : <Sparkles size={18} />}
          <span className="vg-emoji">{option.icon}</span>
          <span>{option.label}</span>
        </button>)}
    </div>
  </div>
}

/** Cat in the middle; ad banners fly in from the edges and must be closed with their X. */
export function BannerDefenseBoard({ game, selected, onChange }: BoardProps) {
  const [spawned, setSpawned] = useState(1)
  const [arrived, setArrived] = useState<string[]>([])
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  useEffect(() => {
    if (spawned > game.options.length) return
    const timer = window.setTimeout(() => setSpawned(value => value + 1), 850)
    timers.current.push(timer)
    return () => clearTimeout(timer)
  }, [spawned, game.options.length])
  const active = game.options.slice(0, spawned).filter(option => !selected.includes(option.id) && !arrived.includes(option.id))
  const positions = ['left', 'top', 'right', 'bottom']
  function close(option: Option) {
    if (!selected.includes(option.id)) onChange([...selected, option.id])
  }
  function onArrive(option: Option) {
    setArrived(previous => previous.includes(option.id) ? previous : [...previous, option.id])
  }
  return <div className="vg-board vg-banners">
    <div className="banner-arena">
      <div className={`cat-hero ${arrived.length ? 'cat-hit' : ''}`}>
        <CatSvg />
        <span className="cat-name">Котик</span>
      </div>
      {active.map((option, index) =>
        <div key={option.id} className={`banner-card banner-${positions[index % positions.length]}`}
          style={{ animationDuration: `${5 + (index % 3)}s` }}
          onAnimationEnd={() => onArrive(option)}>
          <span className="banner-icon">{option.icon}</span>
          <span>{option.label}</span>
          <button type="button" className="banner-close" aria-label={`Закрыть баннер: ${option.label}`}
            onClick={() => close(option)}><X size={16} /></button>
        </div>)}
    </div>
    <div className="vg-friends-status" role="status">
      <span>Закрыто опасных: {selected.length}</span>
      <span>{spawned > game.options.length && active.length === 0 ? 'Все баннеры улажены — проверяй!' : 'Баннеры летят…'}</span>
      {arrived.length > 0 && <span className="vg-warning"><ShieldAlert size={15} /> Добрались до котика: {arrived.length}</span>}
    </div>
  </div>
}

function CatSvg() {
  return <svg viewBox="0 0 120 110" className="cat-svg" aria-hidden="true">
    <ellipse cx="60" cy="88" rx="34" ry="18" fill="#8f7ae5" />
    <path d="M28 46 L22 22 L44 36 Z" fill="#b3a3f2" />
    <path d="M92 46 L98 22 L76 36 Z" fill="#b3a3f2" />
    <circle cx="60" cy="52" r="34" fill="#c9bdf7" />
    <circle cx="48" cy="48" r="5" fill="#2c2c4c" />
    <circle cx="72" cy="48" r="5" fill="#2c2c4c" />
    <path d="M54 62 Q60 68 66 62" stroke="#2c2c4c" strokeWidth="3" fill="none" strokeLinecap="round" />
    <ellipse cx="38" cy="60" rx="7" ry="4" fill="#f2b8c6" />
    <ellipse cx="82" cy="60" rx="7" ry="4" fill="#f2b8c6" />
    <path d="M60 78 Q58 86 64 84" stroke="#2c2c4c" strokeWidth="2.5" fill="none" strokeLinecap="round" />
  </svg>
}

/** Slide over the snapshot and cover every detail that reveals personal information. */
export function PrivacyRevealBoard({ game, selected, onChange }: BoardProps) {
  function toggle(id: string) {
    onChange(selected.includes(id) ? selected.filter(item => item !== id) : [...selected, id])
  }
  return <div className="vg-board vg-reveal">
    <div className="photo-scene">
      <span className="scene-prop" style={{ left: '6%', top: '78%', fontSize: 44 }}>🪟</span>
      <span className="scene-prop" style={{ left: '84%', top: '80%', fontSize: 40 }}>🛋️</span>
      <span className="scene-prop" style={{ left: '4%', top: '4%', fontSize: 34 }}>☀️</span>
      {game.options.filter(option => option.x !== undefined).map(option => {
        const covered = selected.includes(option.id)
        return <button type="button" key={option.id}
          className={`hotspot ${covered ? 'is-covered' : ''}`}
          style={{ left: `${option.x}%`, top: `${option.y}%`, width: `${option.w}%`, height: `${option.h}%` }}
          aria-pressed={covered} aria-label={covered ? `Скрыто: ${option.label}` : `Проверить: ${option.label}`}
          onClick={() => toggle(option.id)}>
          <span className="hotspot-emoji">{option.icon}</span>
          {covered && <span className="hotspot-cover">🩹</span>}
        </button>
      })}
    </div>
    <p className="vg-hint-line">Нажми на место на снимке, чтобы закрыть его пластырем конфиденциальности. Найдено: {selected.length}</p>
  </div>
}

/** Connect devices with lines so everyone has internet and Shum intercepts nothing. */
export function NetworkMapBoard({ game, selected, onChange }: BoardProps) {
  const nodes = game.nodes!
  const byId = Object.fromEntries(nodes.map(node => [node.id, node]))
  function toggle(id: string) {
    onChange(selected.includes(id) ? selected.filter(item => item !== id) : [...selected, id])
  }
  return <div className="vg-board vg-network">
    <div className="net-canvas">
      <svg className="net-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {game.options.map(option => {
          const [a, b] = option.nodes!
          const from = byId[a]
          const to = byId[b]
          const active = selected.includes(option.id)
          return <line key={option.id} x1={from.x} y1={from.y} x2={to.x} y2={to.y}
            className={active ? 'net-line is-on' : 'net-line'} />
        })}
      </svg>
      {nodes.map(node =>
        <div key={node.id} className={`net-node ${node.danger ? 'net-danger' : ''}`}
          style={{ left: `${node.x}%`, top: `${node.y}%` }}>
          <span className="net-node-icon">{node.icon}</span>
          <span>{node.label}</span>
        </div>)}
    </div>
    <div className="net-controls" aria-label="Возможные соединения">
      {game.options.map(option =>
        <button type="button" key={option.id} className={selected.includes(option.id) ? 'game-option is-selected' : 'game-option'}
          aria-pressed={selected.includes(option.id)} onClick={() => toggle(option.id)}>
          {selected.includes(option.id) ? <Check size={18} /> : <Sparkles size={18} />}
          <span className="vg-emoji">{option.icon}</span>
          <span>{option.label}</span>
        </button>)}
    </div>
  </div>
}

export const VISUAL_MODES = ['friend-catch', 'profile-builder', 'banner-defense', 'privacy-reveal', 'network-map'] as const

export function VisualBoard({ game, selected, onChange }: BoardProps) {
  switch (game.mode) {
    case 'friend-catch': return <FriendCatchBoard game={game} selected={selected} onChange={onChange} />
    case 'profile-builder': return <ProfileBuilderBoard game={game} selected={selected} onChange={onChange} />
    case 'banner-defense': return <BannerDefenseBoard game={game} selected={selected} onChange={onChange} />
    case 'privacy-reveal': return <PrivacyRevealBoard game={game} selected={selected} onChange={onChange} />
    case 'network-map': return <NetworkMapBoard game={game} selected={selected} onChange={onChange} />
    default: return null
  }
}
