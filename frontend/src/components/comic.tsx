import { useState } from 'react'
import { ChevronRight, RotateCcw } from 'lucide-react'
import type { MascotLine } from '../model'

export const mascotNames = { lira: 'Лира', piko: 'Пико', shum: 'Шум' } as const

export function ComicArt({ scene, className = '', eager = false }: {
  scene: string; className?: string; eager?: boolean
}) {
  return <img className={`comic-art ${className}`} src={`/mascots/scenes/${scene}.webp`}
    alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" />
}

export function Speaker({ id }: { id: MascotLine['speaker'] }) {
  return <b className={`comic-speaker mascot-${id}`}>{mascotNames[id]}</b>
}

export function ComicPanel({ scene, lines, className = '', eager = false }: {
  scene: string; lines: readonly [MascotLine, ...MascotLine[]]; className?: string; eager?: boolean
}) {
  const [step, setStep] = useState(0)
  const line = lines[step]
  const last = step === lines.length - 1
  const Next = last ? RotateCcw : ChevronRight

  return <section className={`comic-panel ${className}`} aria-label="Сцена с командой">
    <ComicArt scene={scene} eager={eager} />
    <div className="comic-bubble">
      <div className="comic-line" aria-live="polite">
        <Speaker id={line.speaker} />
        <p>{line.text}</p>
      </div>
      {lines.length > 1 && <button type="button" className="comic-next" onClick={() => setStep(last ? 0 : step + 1)}
        aria-label={last ? 'Повторить разговор' : 'Следующая реплика'}><Next size={20} aria-hidden="true" /></button>}
    </div>
  </section>
}

export const pageScenes = {
  welcome: [
    { speaker: 'lira', text: 'Заходи! Мы как раз собираем команду для первой миссии.' },
    { speaker: 'piko', text: 'Я возьму лупу. В прошлый раз Шум спрятал подсказку на конверте!' },
    { speaker: 'shum', text: 'Гм. В этот раз конверт тут совершенно ни при чём.' },
  ],
  login: [
    { speaker: 'lira', text: 'С возвращением! После входа найдёшь свой прогресс в обзоре.' },
    { speaker: 'piko', text: 'А я пока придержу тебе дверь.' },
  ],
  register: [
    { speaker: 'piko', text: 'Для тебя уже готово место в команде. Как тебя называть?' },
    { speaker: 'lira', text: 'Заведи аккаунт, чтобы сохранять игры, очки и находки.' },
  ],
  dashboard: [
    { speaker: 'piko', text: 'Я разложил наши находки. Продолжим с того, что ещё предстоит пройти?' },
    { speaker: 'shum', text: 'Если захочешь переиграть мою ловушку, открой её из истории.' },
  ],
  academy: [
    { speaker: 'lira', text: 'Выбирай тему. В каждом уроке есть разговор с командой и мини-игры.' },
    { speaker: 'piko', text: 'А когда пройдёшь игры темы, откроется итоговый тест.' },
  ],
  missions: [
    { speaker: 'shum', text: 'На верстаке почта, чаты и куча странных находок. Что проверим?' },
    { speaker: 'piko', text: 'Нажми на тип тренажёра, чтобы найти нужные задания.' },
  ],
  profile: [
    { speaker: 'lira', text: 'Здесь твои достижения и история. Имя в команде можно поменять ниже.' },
    { speaker: 'shum', text: 'Смотри, сколько мест осталось на полке для наград!' },
  ],
  security: [
    { speaker: 'piko', text: 'Хочешь сменить пароль или проверить, где открыт аккаунт? Всё здесь.' },
  ],
  outage: [
    { speaker: 'piko', text: 'На пульте сбой. Давай попробуем ещё раз.' },
  ],
} satisfies Record<string, readonly [MascotLine, ...MascotLine[]]>

export function PageComic({ scene, className }: { scene: keyof typeof pageScenes; className?: string }) {
  return <ComicPanel key={scene} scene={scene} lines={pageScenes[scene]} className={className} eager />
}
