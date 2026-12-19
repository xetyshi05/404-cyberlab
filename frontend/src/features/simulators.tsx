import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { Camera, CircleCheck, Contact, FileArchive, KeyRound, LockKeyhole, Mail, MapPin, Mic, Monitor, ShieldAlert, Smartphone } from 'lucide-react'
import type { Mission, Question } from '../model'
import { Button } from '../components/ui/button'

export function Choices({ item, value, onChange, switches = false }: {
  item: Question; value?: string[]; onChange: (selection: string[]) => void; switches?: boolean
}) {
  const name = useId()
  const multiple = item.kind === 'multiple'
  const icons = [Camera, Mic, MapPin, Contact]
  return <div className={switches ? 'choices choices-switch' : 'choices'}>{item.options.map((option, index) => {
    const checked = value?.includes(option.id) ?? false
    const Icon = icons[index]
    return <label className={checked ? 'choice chosen' : 'choice'} key={option.id}>
      <input type={multiple ? 'checkbox' : 'radio'} role={switches ? 'switch' : undefined} name={name} checked={checked}
        onChange={() => onChange(multiple ? checked ? (value ?? []).filter(id => id !== option.id) : [...(value ?? []), option.id] : [option.id])} />
      {switches && Icon && <Icon size={18} />}<span>{option.label}</span>
      {switches && <span className="switch-track" aria-hidden="true" />}
    </label>
  })}</div>
}
export function MailSimulator({ mission, inbox, xp }: { mission: Mission; inbox: Mission[]; xp: number }) {
  return <div className="simulation">
    <div className="simulation-bar"><Mail size={18} /> Учебная почта <span>Входящие</span></div>
    <div className="mail-client"><nav className="mail-inbox" aria-label="Учебные письма">
      {inbox.map(message => message.unlock > xp
        ? <span className="mail-list-item" key={message.id}><LockKeyhole size={15} />{message.data.subject}</span>
        : <Link className="mail-list-item" key={message.id} to={`/missions/${message.id}`}
            aria-current={message.id === mission.id ? 'page' : undefined}><Mail size={15} />{message.data.subject}</Link>)}
    </nav>
    <div className="mail-body"><h2>{mission.data.subject}</h2><div className="mail-from"><span className="avatar"><Mail size={18} /></span>
      <div><small>Отправитель</small><span>{mission.data.sender}</span></div></div>
      <p>{mission.data.body}</p>
      {mission.data.address && <div className="simulation-field">Указанный адрес <code>{mission.data.address}</code></div>}
      {mission.data.attachment && <div className="simulation-field"><FileArchive size={16} /> {mission.data.attachment}</div>}
    </div>
  </div></div>
}
export function ChatSimulator({ mission, onBranch }: { mission: Mission; onBranch: (index: number) => void }) {
  const [branch, setBranch] = useState<number>()
  const choices = mission.data.branches ?? []
  return <div className="simulation">
    <div className="simulation-bar"><span className="avatar"><Smartphone size={17} /></span> {mission.data.actor} <span>Учебный чат</span></div>
    <div className="chat-body" aria-live="polite">
      <p className="bubble received">{mission.data.message}</p>
      {branch !== undefined && <><p className="bubble sent">{choices[branch][0]}</p><p className="bubble received">{choices[branch][1]}</p></>}
    </div>
    <div className="chat-actions">{choices.map(([choice], index) => <Button key={choice} variant="secondary"
      aria-pressed={branch === index} onClick={() => { setBranch(index); onBranch(index) }}>{choice}</Button>)}</div>
  </div>
}
export function PasswordSimulator() {
  const [sample, setSample] = useState('')
  const length = Array.from(sample).length
  const common = /password|qwerty|qwertz|admin|пароль|letmein|1234|0000|йцукен/i.test(sample)
  const repeats = /(.)\1{2,}|(.{2,4})\2{2,}/u.test(sample)
  const predictable = /^(19|20)[0-9]{2}$|^[0-9]+$|abcdef|asdf|0987/i.test(sample)
  const checks = [
    { good: length >= 16, title: 'Добавьте длину', note: 'Для этого упражнения попробуйте 16 символов или больше.' },
    { good: !common && !predictable, title: 'Избегайте знакомых шаблонов', note: 'Типичные слова, даты и последовательности легко предугадать.' },
    { good: !repeats, title: 'Уберите повторы', note: 'Повторяющиеся символы и блоки добавляют длину, но мало разнообразия.' },
  ]
  return <div className="simulation">
    <div className="simulation-bar"><KeyRound size={18} /> Проверка учебной комбинации <span>В браузере</span></div>
    <div className="simulator-body"><p className="inline-alert"><ShieldAlert size={18} /> Не вводите реальные пароли. Поле предназначено для вымышленных примеров.</p>
      <label className="field">Учебный пароль<input type="password" autoComplete="off" autoCorrect="off" spellCheck={false}
        maxLength={128} value={sample} onChange={event => setSample(event.target.value)} placeholder="Введите вымышленную комбинацию" /></label>
      <div className="password-checks" aria-live="polite">{sample ? checks.map(check => <div key={check.title}>
        {check.good ? <CircleCheck size={18} className="good-icon" /> : <ShieldAlert size={18} className="warning-icon" />}
        <p>{check.note}</p></div>) : <p className="muted">Введите пример, чтобы увидеть обратную связь.</p>}</div>
    </div>
  </div>
}
export function PrivacySimulator({ mission, value, onChange }: { mission: Mission; value: string[]; onChange: (value: string[]) => void }) {
  return <div className="simulation">
    <div className="simulation-bar"><Smartphone size={18} /> Разрешения приложения <span>Учебное устройство</span></div>
    <div className="simulator-body"><h2>{mission.data.app}</h2><p className="muted">{mission.prompt}</p>
      <Choices item={mission} value={value} onChange={onChange} switches />
    </div>
  </div>
}
export function SpotSimulator({ mission, value, onChange }: { mission: Mission; value?: string[]; onChange: (value: string[]) => void }) {
  return <div className="simulation">
    <div className="simulation-bar"><Monitor size={18} /> Учебный браузер <span>Локальный макет</span></div>
    <div className="browser-address"><LockKeyhole size={15} /><code>{mission.data.address}</code></div>
    <div className="simulator-body"><small className="muted">{mission.data.site}</small><h2>{mission.data.headline}</h2>
      {mission.data.price && <p className="browser-price">{mission.data.price}</p>}
      <p className="muted">{mission.prompt}</p>
      <div className="spot-map">{mission.options.map(option => {
        const checked = value?.includes(option.id) ?? false
        return <label className={`spot-detail ${checked ? 'marked' : ''}`} key={option.id}>
          <input type="checkbox" checked={checked} onChange={() => onChange(checked
            ? (value ?? []).filter(id => id !== option.id)
            : [...(value ?? []), option.id])} />
          <span>{option.label}</span>
        </label>
      })}</div>
    </div>
  </div>
}
