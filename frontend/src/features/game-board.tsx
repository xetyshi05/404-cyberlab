import { ArrowDownToLine, Check, Cat, ChevronRight, Crosshair, Eraser, EyeOff, Gamepad2, Inbox, ListOrdered, Network, Radar, Route, Trash2, Undo2, UserPlus, IdCard } from 'lucide-react'
import { MascotPortrait, MascotSpeech } from '../components/mascots'
import { VisualBoard } from './visual-games'
import { Button } from '../components/ui/button'
import type { MiniGame } from '../model'

export const gameModeNames = {
  scan: 'Поиск деталей', route: 'Маршрут действий', choice: 'Выбор действия',
  sort: 'Сортировка', build: 'Сборка пароля',
  'friend-catch': 'Корзина друзей', 'profile-builder': 'Сборка профиля',
  'banner-defense': 'Спаси котика', 'privacy-reveal': 'Сотри лишнее', 'network-map': 'Карта сети',
}
export const gameModeIcons = {
  scan: Crosshair, route: Route, choice: Gamepad2, sort: Inbox, build: Gamepad2,
  'friend-catch': UserPlus, 'profile-builder': IdCard, 'banner-defense': Cat,
  'privacy-reveal': EyeOff, 'network-map': Network,
}
const VISUAL_MODES = ['friend-catch', 'profile-builder', 'banner-defense', 'privacy-reveal', 'network-map']

export function GameBoard({ game, selected, onChange }: {
  game: MiniGame; selected: string[]; onChange: (selection: string[]) => void
}) {
  const ModeIcon = gameModeIcons[game.mode]
  const ordered = game.mode === 'route'
  const multiple = game.mode === 'scan' || game.mode === 'sort'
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
    {game.mode === 'sort' && <SortBoard game={game} selected={selected} onChange={onChange} />}
    {game.mode === 'build' && <BuildBoard game={game} selected={selected} onChange={onChange} />}
    {VISUAL_MODES.includes(game.mode) && <VisualBoard game={game} selected={selected} onChange={onChange} />}
    {!['sort', 'build', ...VISUAL_MODES].includes(game.mode) && <div className="game-options" aria-label={ordered ? 'Доступные шаги' : 'Игровые карточки'}>
      {game.options.map(option => {
        const active = selected.includes(option.id)
        return <button type="button" key={option.id} className={active ? 'game-option is-selected' : 'game-option'}
          disabled={ordered && active} aria-pressed={ordered ? undefined : active} onClick={() => toggle(option.id)}>
          {active ? <Check size={19} /> : ordered ? <ArrowDownToLine size={17} /> : multiple ? <Crosshair size={19} /> : <ChevronRight size={19} />}
          <span>{option.label}</span>
        </button>
      })}
    </div>}
    <div className="game-board-footer">
      <p role="status">{ordered ? `Шагов на маршруте: ${selected.length} из ${game.options.length}`
        : game.mode === 'sort' ? `Перенесено в «${game.zones![1]}»: ${selected.length}`
          : game.mode === 'build' ? `Части использованы: ${selected.length}`
            : VISUAL_MODES.includes(game.mode) ? `Выбрано: ${selected.length}`
              : multiple ? `Отмечено деталей: ${selected.length}` : selected.length ? 'Действие выбрано' : 'Выберите действие'}</p>
      {selected.length > 0 && <Button variant="ghost" onClick={() => onChange([])}><Undo2 size={16} /> Сбросить выбор</Button>}
    </div>
  </section>
}

const RULE_LABELS = {
  min_length: (value: number) => `Длина от ${value} символов`,
  min_parts: (value: number) => `Минимум ${value} частей`,
  require_digit: () => 'Есть хотя бы одна цифра',
  require_symbol: () => 'Есть специальный символ',
  forbid_ids: () => 'Без предсказуемых заготовок Шума',
}

function BuildBoard({ game, selected, onChange }: {
  game: MiniGame; selected: string[]; onChange: (selection: string[]) => void
}) {
  const rules = game.rules!
  const assembled = selected.map(id => game.options.find(option => option.id === id)?.value ?? '').join('')
  function drop(index: number) {
    onChange(selected.filter((_, position) => position !== index))
  }
  return <>
    <div className="build-field" aria-label="Собранный пароль">
      <span className="build-preview">{assembled || 'Начните добавлять части…'}</span>
      <span className="build-length">{assembled.length} симв. · {selected.length} част.</span>
      {selected.length > 0 && <button type="button" className="build-clear" aria-label="Убрать последнюю часть" onClick={() => drop(selected.length - 1)}><Eraser size={16} /></button>}
    </div>
    <ul className="build-rules" aria-label="Критерии пароля">
      {(Object.keys(RULE_LABELS) as Array<keyof typeof RULE_LABELS>).map(rule => {
        if (rule === 'min_length' || rule === 'min_parts') {
          return <li key={rule}>{RULE_LABELS[rule](rules[rule])}</li>
        }
        if (rule === 'forbid_ids' && !rules.forbid_ids.length) return null
        return <li key={rule}>{RULE_LABELS[rule]()}</li>
      })}
    </ul>
    <div className="game-options" aria-label="Доступные части">
      {game.options.map(option => {
        const used = selected.includes(option.id)
        return <button type="button" key={option.id} className={used ? 'game-option is-selected' : 'game-option'}
          disabled={used} onClick={() => onChange([...selected, option.id])}>
          {used ? <Check size={19} /> : <ChevronRight size={19} />}
          <span>{option.label}</span>
        </button>
      })}
    </div>
  </>
}

function SortBoard({ game, selected, onChange }: {
  game: MiniGame; selected: string[]; onChange: (selection: string[]) => void
}) {
  const zones = game.zones ?? ['Оставить', 'Корзина']
  function move(id: string) {
    onChange(selected.includes(id) ? selected.filter(optionId => optionId !== id) : [...selected, id])
  }
  function onDrop(event: React.DragEvent, target: 'left' | 'right') {
    event.preventDefault()
    const id = event.dataTransfer.getData('text/plain')
    if (game.options.some(option => option.id === id)) {
      if (target === 'right' && !selected.includes(id)) onChange([...selected, id])
      if (target === 'left' && selected.includes(id)) onChange(selected.filter(optionId => optionId !== id))
    }
  }
  const card = (option: (typeof game.options)[number], side: 'left' | 'right') =>
    <button type="button" key={`${side}-${option.id}`} className="game-option sort-card" draggable
      onDragStart={event => event.dataTransfer.setData('text/plain', option.id)}
      onClick={() => move(option.id)}>
      {side === 'right' ? <Trash2 size={17} /> : <ChevronRight size={17} />}
      <span>{option.label}</span>
    </button>
  return <div className="sort-board">
    {[['left', zones[0]], ['right', zones[1]]].map(([side, title]) =>
      <div key={side} className={`sort-zone sort-${side}`}
        onDragOver={event => event.preventDefault()}
        onDrop={event => onDrop(event, side as 'left' | 'right')}
        aria-label={title}>
        <h3><Inbox size={17} /> {title}</h3>
        {game.options.filter(option => (side === 'right') === selected.includes(option.id))
          .map(option => card(option, side as 'left' | 'right'))}
      </div>)}
  </div>
}

export function GameBrief({ game }: { game: MiniGame }) {
  return <aside className="game-brief">
    <div className="panel game-brief-panel"><h2><Radar size={19} /> Команда на связи</h2>
      <MascotSpeech id="shum">У меня в этой сцене припасена маленькая хитрость. Сработает?</MascotSpeech>
      <MascotSpeech id="lira">{game.mode === 'route' ? 'Выбирайте карточки в том порядке, в котором будете действовать. Любой шаг можно убрать.'
        : game.mode === 'scan' ? 'Отметьте все подходящие детали, затем отправьте результат.'
          : game.mode === 'sort' ? 'Перетащите карточки в нужную зону или просто нажмите на карточку. Проверяйте, когда всё разложено.'
            : game.mode === 'build' ? 'Нажимайте на части, чтобы собрать их в нужном порядке. Следите за критериями и не берите заготовки Шума.'
              : game.mode === 'friend-catch' ? 'Нажимайте на карточки настоящих друзей, чтобы принять их. Сомнительные пусть летят мимо!'
                : game.mode === 'profile-builder' ? 'Выбирайте наклейки для страницы: интересы — можно, личные данные — нет.'
                  : game.mode === 'banner-defense' ? 'Ловите баннеры крестиком до котика. Безопасные уведомления не трогайте.'
                    : game.mode === 'privacy-reveal' ? 'Нажимайте на детали снимка, чтобы закрыть их пластырем.'
                      : game.mode === 'network-map' ? 'Соединяйте устройства безопасными линиями — и все будут онлайн.'
                        : 'Выберите одно действие и проверьте, как оно повлияет на ситуацию.'}</MascotSpeech>
    </div>
    <details className="panel game-hint"><summary><ListOrdered size={18} /> Спросить Пико</summary>
      <MascotSpeech id="piko">{game.hint}</MascotSpeech>
    </details>
  </aside>
}
