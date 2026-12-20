import { useState, type DragEvent } from 'react'
import { ArrowLeft, ArrowRight, Check, EyeOff, Inbox, UserMinus, UserPlus, X } from 'lucide-react'
import type { MiniGame } from '../model'
import { Button } from '../components/ui/button'
import { GameArt } from './game-art'

export type BoardProps = { game: MiniGame; selected: string[]; onChange: (selection: string[]) => void }
type Decision = 'left' | 'right'
export type Decisions = Partial<Record<string, Decision>>

export function usesDecisions(game: MiniGame) {
  return game.mode === 'sort' || game.mode === 'friend-catch' || game.mode === 'banner-defense'
}

export function networkSources(game: MiniGame) {
  return Array.from(new Set(game.options.flatMap(option => option.nodes ? [option.nodes[0]] : [])))
}

export function decisionActions(game: MiniGame): [string, string] {
  if (game.mode === 'friend-catch') return ['Отклонить', 'Принять в друзья']
  if (game.mode === 'banner-defense') return ['Оставить', 'Закрыть']
  return game.zones ?? ['Оставить', 'Корзина']
}

export function DecisionBoard({ game, decisions, onDecide }: {
  game: MiniGame; decisions: Decisions; onDecide: (id: string, decision: Decision) => void
}) {
  const [index, setIndex] = useState(0)
  const [dropTarget, setDropTarget] = useState<Decision>()
  const sortable = game.mode === 'sort'
  const option = game.options[index]
  const friends = game.mode === 'friend-catch'
  const banners = game.mode === 'banner-defense'
  const zones = decisionActions(game)
  const LeftIcon = friends ? UserMinus : Inbox
  const RightIcon = friends ? UserPlus : banners ? X : ArrowRight
  const done = Object.keys(decisions).length
  function decide(side: Decision) {
    onDecide(option.id, side)
    const next = game.options.findIndex((item, position) => position > index && !decisions[item.id])
    const remaining = game.options.findIndex(item => item.id !== option.id && !decisions[item.id])
    if (next >= 0 || remaining >= 0) setIndex(next >= 0 ? next : remaining)
  }
  function dropEvents(side: Decision) {
    if (!sortable) return {}
    return {
      onDragOver: (event: DragEvent) => {
        if (!event.dataTransfer.types.includes('application/x-game-card')) return
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
        setDropTarget(side)
      },
      onDragLeave: (event: DragEvent) => {
        if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) {
          setDropTarget(undefined)
        }
      },
      onDrop: (event: DragEvent) => {
        event.preventDefault()
        setDropTarget(undefined)
        if (event.dataTransfer.getData('application/x-game-card') === option.id) decide(side)
      },
    }
  }
  return <div className="game-interior decision-board">
    <article className="decision-stage" aria-live="polite" draggable={sortable}
      onDragStart={event => {
        if (!sortable) return
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('application/x-game-card', option.id)
      }} onDragEnd={() => setDropTarget(undefined)}>
      <div className="decision-counter">Карточка {index + 1} из {game.options.length}</div>
      <GameArt name={option.art} className="decision-art" />
      {banners && <GameArt name="kitten" className="decision-kitten" />}
      <h3>{option.label}</h3>
      <p>{decisions[option.id] ? `Твой выбор: «${zones[decisions[option.id] === 'right' ? 1 : 0]}»` : 'Выбери действие'}</p>
    </article>
    <div className="decision-actions">
      <Button variant="secondary" className={dropTarget === 'left' ? 'decision-drop-target' : undefined}
        aria-pressed={decisions[option.id] === 'left'} onClick={() => decide('left')} {...dropEvents('left')}><LeftIcon size={20} /> {zones[0]}</Button>
      <Button variant="secondary" className={dropTarget === 'right' ? 'decision-drop-target' : undefined}
        aria-pressed={decisions[option.id] === 'right'} onClick={() => decide('right')} {...dropEvents('right')}><RightIcon size={20} /> {zones[1]}</Button>
      {sortable && zones.map((zone, side) => <span className="destination-count" key={zone}>
        Карточек здесь: {Object.values(decisions).filter(value => value === (side === 0 ? 'left' : 'right')).length}
      </span>)}
    </div>
    <div className="decision-navigation" aria-label="Перейти к карточке">
      <Button variant="ghost" aria-label="Предыдущая карточка" disabled={index === 0} onClick={() => setIndex(index - 1)}><ArrowLeft size={18} /></Button>
      <div className="decision-pages">
        {game.options.map((item, position) => <button type="button" key={item.id}
          aria-label={`Карточка ${position + 1}${decisions[item.id] ? ', решение принято' : ''}`}
          aria-current={position === index ? 'step' : undefined} onClick={() => setIndex(position)}>
          {position + 1}{decisions[item.id] && <Check size={12} aria-hidden="true" />}
        </button>)}
      </div>
      <Button variant="ghost" aria-label="Следующая карточка" disabled={index === game.options.length - 1} onClick={() => setIndex(index + 1)}><ArrowRight size={18} /></Button>
    </div>
    <p className="game-progress" role="status">{done === game.options.length
      ? 'Все карточки разобраны. Можно изменить выбор или проверить решение.'
      : `Решения приняты: ${done} из ${game.options.length}`}</p>
  </div>
}

export function ProfileBuilderBoard({ game, selected, onChange }: BoardProps) {
  function toggle(id: string) {
    onChange(selected.includes(id) ? selected.filter(item => item !== id) : [...selected, id])
  }
  return <div className="game-interior profile-board">
    <section className="profile-card" aria-label="Предпросмотр открытой страницы">
      <GameArt name="kitten" className="profile-avatar" />
      <h3>Открытая страница</h3>
      <div className="profile-stickers" aria-live="polite">
        {selected.length === 0 && <p className="muted">Добавь наклейки из набора.</p>}
        {game.options.filter(option => selected.includes(option.id)).map(option =>
          <span className="profile-sticker" key={option.id}><GameArt name={option.art} />{option.label}</span>)}
      </div>
    </section>
    <div className="profile-palette" aria-label="Наклейки для страницы">
      {game.options.map(option => <button type="button" key={option.id}
        className="game-tile" aria-pressed={selected.includes(option.id)} onClick={() => toggle(option.id)}>
        <GameArt name={option.art} />
        <span>{option.label}</span>
        {selected.includes(option.id) && <Check className="game-tile-mark" size={18} aria-hidden="true" />}
      </button>)}
    </div>
  </div>
}

export function PrivacyRevealBoard({ game, selected, onChange }: BoardProps) {
  return <div className="game-interior">
    <div className="photo-scene" role="group" aria-label="Снимок перед публикацией">
      {game.options.map(option => {
        const covered = selected.includes(option.id)
        return <button type="button" key={option.id} className={covered ? 'hotspot is-covered' : 'hotspot'}
          style={{ left: `${option.x}%`, top: `${option.y}%`, width: `${option.w}%`, height: `${option.h}%` }}
          aria-label={option.label} aria-pressed={covered}
          onClick={() => onChange(covered ? selected.filter(id => id !== option.id) : [...selected, option.id])}>
          {covered ? <span className="hotspot-cover"><EyeOff size={20} aria-hidden="true" /> Скрыто</span> : <>
            <GameArt name={option.art} />
            <span className="hotspot-label">{option.detail}</span>
          </>}
        </button>
      })}
    </div>
  </div>
}

export function NetworkMapBoard({ game, selected, onChange }: BoardProps) {
  const [source, setSource] = useState<string>()
  const nodes = game.nodes ?? []
  const sources = networkSources(game)
  const links = game.options.filter(option => option.nodes?.[0] === source)
  const active = links.find(option => selected.includes(option.id))
  function connect(id: string) {
    const link = links.find(option => option.nodes?.[1] === id)
    if (!link) return
    const others = selected.filter(item => !links.some(option => option.id === item))
    onChange(active?.id === link.id ? others : [...others, link.id])
    setSource(undefined)
  }
  return <div className="game-interior network-board">
    <p className="game-progress" role="status">{source
      ? `${nodes.find(node => node.id === source)?.label}: выбери, куда провести линию.`
      : 'Нажми на телефон, ноутбук или домашний роутер.'}</p>
    <div className="net-canvas" role="group" aria-label="Карта сети">
      <svg className="net-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {game.options.map(option => {
          const [from, to] = (option.nodes ?? []).map(id => nodes.find(node => node.id === id))
          if (!from || !to) return null
          const connected = selected.includes(option.id)
          if (!connected && !links.includes(option)) return null
          return <line key={option.id} className={connected ? 'net-line is-on' : 'net-line'}
            x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
        })}
      </svg>
      {nodes.map(node => {
        const destination = links.some(option => option.nodes?.[1] === node.id)
        const origin = sources.includes(node.id)
        return <button type="button" key={node.id} className="net-node"
          style={{ left: `${node.x}%`, top: `${node.y}%` }}
          disabled={!origin && !destination}
          aria-pressed={destination ? active?.nodes?.[1] === node.id : origin ? source === node.id : undefined}
          onClick={() => destination ? connect(node.id) : setSource(node.id === source ? undefined : node.id)}>
          <GameArt name={node.art} /><span>{node.label}</span>
        </button>
      })}
    </div>
    <div className="net-connections" aria-label="Настроенные соединения">
      {sources.map(id => {
        const link = game.options.find(option => option.nodes?.[0] === id && selected.includes(option.id))
        const name = nodes.find(node => node.id === id)?.label
        return <button type="button" key={id} onClick={() => setSource(id)} aria-pressed={source === id}>
          {link ? <Check size={16} /> : <ArrowRight size={16} />}{link?.label ?? `${name} — выбери соединение`}
        </button>
      })}
    </div>
  </div>
}
