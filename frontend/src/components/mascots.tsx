import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, RotateCcw } from 'lucide-react'
import type { MascotLine } from '../model'

const cast = {
  lira: { name: 'Лира', role: 'Капитан команды', description: 'Ведёт расследования и помогает принять решение.' },
  piko: { name: 'Пико', role: 'Напарник-обезьянка', description: 'Замечает детали и подсказывает, что проверить.' },
  shum: { name: 'Шум', role: 'Мошенник лаборатории', description: 'Сорока-плут, которая устраивает учебные ловушки.' },
} as const

export type MascotId = keyof typeof cast

export function MascotPortrait({ id, className = '' }: { id: MascotId; className?: string }) {
  return <img className={`mascot-portrait ${className}`} src={`/mascots/${id}.webp`} alt="" loading="lazy" decoding="async" />
}

export function MascotSpeech({ id, children }: { id: MascotId; children: React.ReactNode }) {
  return <div className={`mascot-speech mascot-${id}`}>
    <MascotPortrait id={id} />
    <div><b>{cast[id].name}</b><p>{children}</p></div>
  </div>
}

export function Dialogue({ lines }: { lines: MascotLine[] }) {
  const [step, setStep] = useState(0)
  const finished = step >= lines.length
  const current = lines[Math.min(step, lines.length - 1)]
  const cast_order = [...new Set(lines.map(line => line.speaker))]
  const advance = () => setStep(value => Math.min(value + 1, lines.length))
  const active = finished ? undefined : current.speaker
  return <div className="dialogue vn" role="group" aria-label="Диалог команды"
    onClick={() => !finished && advance()}>
    <div className="vn-cast" aria-hidden="true">{cast_order.map(id =>
      <div key={id} className={`vn-actor mascot-${id} ${id === active ? 'vn-active' : ''}`}>
        <MascotPortrait id={id} className="vn-portrait" />
        <span>{cast[id].name}</span>
      </div>)}</div>
    <div className="vn-history" aria-hidden="true">
      {step > 0 && !finished && <p><b>{cast[lines[step - 1].speaker].name}:</b> {lines[step - 1].text}</p>}
    </div>
    <div className={`vn-box ${finished ? 'vn-done' : ''}`} aria-live="polite">
      {finished ? <p className="vn-finished">Сцена пройдена. Теперь проверьте себя в мини-играх урока!</p>
        : <>
          <span className="vn-name">{cast[current.speaker].name}</span>
          <p>{current.text}</p>
        </>}
      <div className="vn-controls">
        {finished
          ? <button type="button" className="vn-next" onClick={event => { event.stopPropagation(); setStep(0) }}>
              <RotateCcw size={15} /> Пройти сцену заново</button>
          : <button type="button" className="vn-next" onClick={event => { event.stopPropagation(); advance() }}>
              {step + 1 < lines.length ? 'Далее' : 'Завершить сцену'} <ArrowRight size={15} />
              <small>{step + 1} / {lines.length}</small></button>}
      </div>
    </div>
  </div>
}

export function MascotCast() {
  return <div className="mascot-cast">
    {(Object.keys(cast) as MascotId[]).map(id => <article className={`cast-card mascot-${id}`} key={id}>
      <div className="cast-portrait"><MascotPortrait id={id} /></div>
      <div className="cast-description"><h3>{cast[id].name}</h3><span>{cast[id].role}</span><p>{cast[id].description}</p></div>
    </article>)}
  </div>
}

export function MascotGuide() {
  return <section className="panel mascot-guide">
    <MascotSpeech id="lira">Мы с Пико тренируемся в академии. После теории загляните в мини-игры: Шум уже приготовил ловушки.</MascotSpeech>
    <Link to="/academy">К урокам <ArrowRight size={16} /></Link>
  </section>
}

const trialLines: Record<string, string[]> = {
  accounts: [
    'Одна утечка, а пароли в двух сервисах совпали. С чего начнём?', 'Я разложил способы защиты. Какие из них работают вместе?',
    'Шум предлагает оставить пароли там, где их легко найти. У нас есть варианты.', 'Пико заметил запрос на вход. Кто его начал?',
    'Давайте соберём фразу, которую Шуму будет сложно предугадать.',
  ],
  phishing: [
    'Я разложил письмо на детали. Что стоит проверить?', 'В учебном чате кто-то торопит нас с переводом. Где проверить просьбу?',
    'Я бы нажал прямо на кнопку в письме. Или у вас есть другой путь?', 'Представим, что пароль уже ввели. Какие действия помогут?',
    'В макете почты осталось подозрительное письмо. Выберите безопасное действие.',
  ],
  privacy: [
    'Видеозвонок вот-вот начнётся. Что действительно нужно приложению?', 'Я могу продиктовать наш город. Нужен ли приложению ещё и адрес?',
    'Фото получилось отличным! Я бы выложил его прямо сейчас.', 'Проверяю список приложений, которые давно лежат без дела.',
    'Перед отправкой снимка проверим, кто его увидит и что сможет сделать.',
  ],
  devices: [
    'Посмотрим, откуда устройство должно получать обновление.', 'У меня в макете тоже есть замок. Что он на самом деле обещает?',
    'Сканер нашёл похожие сети. Как выберем подходящую?', 'Представим, что телефон потерян. Какие настройки помогут?',
    'Пико остановился на экране предупреждения. Подскажите, что сделать дальше.',
  ],
}

export function TrialSpeech({ moduleId, index }: { moduleId: string; index: number }) {
  const speaker = (['lira', 'piko', 'shum', 'piko', 'lira'] as const)[index % 5]
  return <MascotSpeech id={speaker}>{trialLines[moduleId]?.[index] ?? 'Разберите ситуацию и выберите решение.'}</MascotSpeech>
}
