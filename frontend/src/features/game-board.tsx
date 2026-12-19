import { ArrowDownToLine, Check, ChevronRight, Crosshair, Gamepad2, ListOrdered, Radar, Route, Undo2 } from 'lucide-react'
import { MascotPortrait, MascotSpeech } from '../components/mascots'
import { Button } from '../components/ui/button'
import type { MiniGame } from '../model'

export const gameModeNames = { scan: 'Поиск деталей', route: 'Маршрут действий', choice: 'Выбор действия' }
export const gameModeIcons = { scan: Crosshair, route: Route, choice: Gamepad2 }

export function GameBoard({ game, selected, onChange }: {
  game: MiniGame; selected: string[]; onChange: (selection: string[]) => void
}) {
  const ModeIcon = gameModeIcons[game.mode]
  const ordered = game.mode === 'route'
  const multiple = game.mode === 'scan'
  function toggle(id: string) {
    if (selected.includes(id)) onChange(selected.filter(optionId => optionId !== id))
    else onChange(ordered || multiple ? [...selected, id] : [id])
  }

  return <section className={`game-board game-board-${game.mode}`}>
    <header className="game-board-bar"><ModeIcon size={20} /><b>{game.scene}</b><span>{gameModeNames[game.mode]}</span></header>
    <div className="game-scene">
      <MascotPortrait id="shum" className="game-antagonist" />
      <div><p>{game.setup}</p><h2>{game.prompt}</h2></div>
      <MascotPortrait id="lira" className="game-team-captain" />
    </div>
    {ordered && <ol className="game-route" aria-label="Ваш порядок действий">
      {game.options.map((slot, index) => {
        const option = game.options.find(item => item.id === selected[index])
        return <li key={slot.id}><span>{index + 1}</span>{option
          ? <button type="button" aria-label={`Убрать шаг ${index + 1}: ${option.label}`} onClick={() => toggle(option.id)}>{option.label}<Undo2 size={16} /></button>
          : <p>Выберите шаг</p>}</li>
      })}
    </ol>}
    <div className="game-options" aria-label={ordered ? 'Доступные шаги' : 'Игровые карточки'}>
      {game.options.map(option => {
        const active = selected.includes(option.id)
        return <button type="button" key={option.id} className={active ? 'game-option is-selected' : 'game-option'}
          disabled={ordered && active} aria-pressed={ordered ? undefined : active} onClick={() => toggle(option.id)}>
          {active ? <Check size={19} /> : ordered ? <ArrowDownToLine size={17} /> : multiple ? <Crosshair size={19} /> : <ChevronRight size={19} />}
          <span>{option.label}</span>
        </button>
      })}
    </div>
    <div className="game-board-footer">
      <p role="status">{ordered ? `Шагов на маршруте: ${selected.length} из ${game.options.length}`
        : multiple ? `Отмечено деталей: ${selected.length}` : selected.length ? 'Действие выбрано' : 'Выберите действие'}</p>
      {selected.length > 0 && <Button variant="ghost" onClick={() => onChange([])}><Undo2 size={16} /> Сбросить выбор</Button>}
    </div>
  </section>
}

export function GameBrief({ game }: { game: MiniGame }) {
  return <aside className="game-brief">
    <div className="panel game-brief-panel"><h2><Radar size={19} /> Команда на связи</h2>
      <MascotSpeech id="shum">У меня в этой сцене припасена маленькая хитрость. Сработает?</MascotSpeech>
      <MascotSpeech id="lira">{game.mode === 'route' ? 'Выбирайте карточки в том порядке, в котором будете действовать. Любой шаг можно убрать.'
        : game.mode === 'scan' ? 'Отметьте все подходящие детали, затем отправьте результат.'
          : 'Выберите одно действие и проверьте, как оно повлияет на ситуацию.'}</MascotSpeech>
    </div>
    <details className="panel game-hint"><summary><ListOrdered size={18} /> Спросить Пико</summary>
      <MascotSpeech id="piko">{game.hint}</MascotSpeech>
    </details>
  </aside>
}
