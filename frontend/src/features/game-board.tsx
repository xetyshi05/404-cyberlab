import { Check, Cat, Crosshair, Eraser, EyeOff, Gamepad2, Inbox, ListOrdered, Network, Route, Undo2, UserPlus, IdCard } from 'lucide-react'
import { MascotSpeech } from '../components/mascots'
import {
  DecisionBoard, networkSources, NetworkMapBoard, PrivacyRevealBoard, ProfileBuilderBoard, usesDecisions,
  type BoardProps, type Decisions,
} from './visual-games'
import { GameArt } from './game-art'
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
const instructions = {
  scan: 'Нажимай на подходящие детали. Повторное нажатие снимает отметку.',
  choice: 'Выбери одну карточку. Чтобы передумать, нажми на другую.',
  route: 'Нажимай на карточки по порядку. Нажми на шаг на маршруте, чтобы убрать его.',
  sort: 'Нажми на нужную ячейку или перетащи в неё карточку. Вернуться к карточке можно по её номеру.',
  build: 'Нажимай на детали, чтобы добавить их в замок. Кнопка с ластиком убирает последнюю часть.',
  'friend-catch': 'Прими знакомых, которых удалось проверить. Отклони остальные запросы.',
  'profile-builder': 'Нажми на наклейку, чтобы добавить её на открытую страницу. Нажми снова, чтобы убрать.',
  'banner-defense': 'Закрывай подозрительные окна крестиком. Обычные уведомления оставляй.',
  'privacy-reveal': 'Нажми на предмет, чтобы закрыть его. Повторное нажатие вернёт предмет в кадр.',
  'network-map': 'Нажми на источник, затем на соседний узел. Чтобы изменить линию, снова выбери источник.',
}

export function GameBoard({ game, selected, onChange, decisions, onDecide, onReset }: BoardProps & {
  decisions: Decisions; onDecide: (id: string, value: 'left' | 'right') => void; onReset: () => void
}) {
  const ModeIcon = gameModeIcons[game.mode]
  const ordered = game.mode === 'route'
  const multiple = game.mode === 'scan'
  const props = { game, selected, onChange }
  function toggle(id: string) {
    if (selected.includes(id)) onChange(selected.filter(optionId => optionId !== id))
    else onChange(ordered || multiple ? [...selected, id] : [id])
  }

  return <section className={`game-board game-board-${game.mode}`}>
    <header className="game-board-bar"><ModeIcon size={20} /><b>{game.scene}</b></header>
    <div className="game-scene">
      <div><p>{game.setup}</p><h2>{game.prompt}</h2></div>
    </div>
    <p className="game-instructions">{instructions[game.mode]}</p>
    {ordered && <ol className="game-route" aria-label="Твой порядок действий">
      {game.options.map((slot, index) => {
        const option = game.options.find(item => item.id === selected[index])
        return <li key={slot.id}><span>{index + 1}</span>{option
          ? <button type="button" aria-label={`Убрать шаг ${index + 1}: ${option.label}`} onClick={() => toggle(option.id)}>
            <GameArt name={option.art} /><span>{option.label}</span><Undo2 size={16} aria-hidden="true" />
          </button>
          : <p>Свободное место</p>}</li>
      })}
    </ol>}
    {usesDecisions(game) && <DecisionBoard game={game} decisions={decisions} onDecide={onDecide} />}
    {game.mode === 'build' && <BuildBoard {...props} />}
    {game.mode === 'profile-builder' && <ProfileBuilderBoard {...props} />}
    {game.mode === 'privacy-reveal' && <PrivacyRevealBoard {...props} />}
    {game.mode === 'network-map' && <NetworkMapBoard {...props} />}
    {(ordered || multiple || game.mode === 'choice') && <div className="game-options" aria-label={ordered ? 'Доступные шаги' : 'Игровые карточки'}>
      {game.options.map(option => {
        const active = selected.includes(option.id)
        return <button type="button" key={option.id} className="game-tile"
          disabled={ordered && active} aria-pressed={ordered ? undefined : active} onClick={() => toggle(option.id)}>
          <GameArt name={option.art} />
          <span>{option.label}</span>
          {active && <Check className="game-tile-mark" size={18} aria-hidden="true" />}
        </button>
      })}
    </div>}
    {!usesDecisions(game) && <div className="game-board-footer">
      <p role="status">{ordered ? `Шагов на маршруте: ${selected.length} из ${game.options.length}`
        : game.mode === 'build' ? `Части использованы: ${selected.length}`
          : game.mode === 'network-map' ? `Соединений: ${selected.length} из ${networkSources(game).length}`
            : game.mode === 'privacy-reveal' ? `Скрыто деталей: ${selected.length}`
              : game.mode === 'choice' ? selected.length ? 'Действие выбрано' : 'Выбери действие'
                : `Выбрано: ${selected.length}`}</p>
      {selected.length > 0 && <Button variant="ghost" onClick={onReset}><Undo2 size={16} /> Сбросить выбор</Button>}
    </div>}
  </section>
}

const RULE_LABELS = {
  min_length: (value: number) => `Длина от ${value} символов`,
  min_parts: (value: number) => `Минимум ${value} частей`,
  require_digit: () => 'Есть хотя бы одна цифра',
  require_symbol: () => 'Есть специальный символ',
  avoid_predictable: () => 'Без предсказуемых заготовок Шума',
}

function BuildBoard({ game, selected, onChange }: {
  game: MiniGame; selected: string[]; onChange: (selection: string[]) => void
}) {
  const rules = game.rules!
  const assembled = selected.map(id => game.options.find(option => option.id === id)?.value ?? '').join('')
  function drop(index: number) {
    onChange(selected.filter((_, position) => position !== index))
  }
  return <div className="game-interior build-board">
    <div className="build-field" aria-label="Собранный пароль">
      <GameArt name="lock" />
      <div className="build-display">
        <span className="build-preview">{assembled || 'Замок ждёт первую часть'}</span>
        <span className="build-length">{[...assembled].length} симв. · {selected.length} част.</span>
      </div>
      {selected.length > 0 && <button type="button" className="build-clear" aria-label="Убрать последнюю часть" onClick={() => drop(selected.length - 1)}><Eraser size={16} /></button>}
    </div>
    <ul className="build-rules" aria-label="Критерии пароля">
      {(Object.keys(RULE_LABELS) as Array<keyof typeof RULE_LABELS>).map(rule => {
        if (rule === 'min_length' || rule === 'min_parts') {
          return <li key={rule}>{RULE_LABELS[rule](rules[rule])}</li>
        }
        if (!rules[rule]) return null
        return <li key={rule}>{RULE_LABELS[rule]()}</li>
      })}
    </ul>
    <div className="game-options build-palette" aria-label="Доступные части">
      {game.options.map(option => {
        const used = selected.includes(option.id)
        return <button type="button" key={option.id} className="game-tile"
          disabled={used} onClick={() => onChange([...selected, option.id])}>
          <GameArt name={option.art} /><span>{option.label}</span>
          {used && <Check className="game-tile-mark" size={18} aria-hidden="true" />}
        </button>
      })}
    </div>
  </div>
}

export function GameBrief({ game, ready }: { game: MiniGame; ready: boolean }) {
  return <aside className="game-brief">
    <div className="game-reaction" aria-live="polite">
      <MascotSpeech id={ready ? 'lira' : 'piko'}>{ready
        ? 'Решение можно проверить. Если сомневаешься, ещё есть время изменить выбор.'
        : 'Я рядом. Если застрянешь, открой мою подсказку.'}</MascotSpeech>
    </div>
    <details className="panel game-hint"><summary><ListOrdered size={18} /> Спросить Пико</summary>
      <MascotSpeech id="piko">{game.hint}</MascotSpeech>
    </details>
  </aside>
}
