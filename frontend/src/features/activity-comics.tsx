import { ComicPanel } from '../components/comic'
import type { MascotLine, MiniGame, Mission } from '../model'

const gameLines: Record<MiniGame['mode'], MascotLine> = {
  scan: { speaker: 'piko', text: 'У меня есть лупа. Давай посмотрим на детали по очереди.' },
  choice: { speaker: 'lira', text: 'Остановимся на секунду. Какое действие здесь нам поможет?' },
  route: { speaker: 'piko', text: 'Карточки перемешались! Помоги выложить их так, чтобы получился план.' },
  sort: { speaker: 'shum', text: 'Я всё смешал. Спорим, ты заметишь, куда положить каждую карточку?' },
  build: { speaker: 'piko', text: 'Я принёс детали для замка. Из них можно собрать разные пароли.' },
  'friend-catch': { speaker: 'piko', text: 'В «Ленте» новые запросы. Некоторых ребят я уже спросил лично.' },
  'profile-builder': { speaker: 'lira', text: 'Давай украсим страницу так, чтобы её можно было открыть всем.' },
  'banner-defense': { speaker: 'piko', text: 'Котик занят рисунком. Разберём окна за него?' },
  'privacy-reveal': { speaker: 'shum', text: 'Отличный кадр! Я бы уже выложил. Пико, что ты там разглядываешь?' },
  'network-map': { speaker: 'lira', text: 'У меня два устройства и домашний роутер. Нарисуй на карте, как пойдёт сигнал.' },
}

const gameReplies: Record<MiniGame['mode'], MascotLine> = {
  scan: { speaker: 'lira', text: 'Если передумаешь, нажми на отмеченную деталь ещё раз.' },
  choice: { speaker: 'piko', text: 'Я сначала сравню варианты. Можно поменять выбор до проверки.' },
  route: { speaker: 'lira', text: 'Сначала подумай, без какого шага остальные не сработают.' },
  sort: { speaker: 'piko', text: 'Положу по одной. Если ошибусь, у каждой карточки есть номер.' },
  build: { speaker: 'shum', text: 'Среди деталей есть и мои заготовки. Поглядим, какие ты выберешь.' },
  'friend-catch': { speaker: 'lira', text: 'Смотри на карточки по порядку. Никто не исчезнет, пока ты читаешь.' },
  'profile-builder': { speaker: 'piko', text: 'Я буду смотреть, как меняется страница, когда ты добавляешь наклейки.' },
  'banner-defense': { speaker: 'lira', text: 'Откроем по одному окну. Так успеем прочитать каждое.' },
  'privacy-reveal': { speaker: 'piko', text: 'Смотрю, что попало в фон. На «Скрыто» можно нажать ещё раз, чтобы вернуть предмет.' },
  'network-map': { speaker: 'piko', text: 'Начну с телефона. Нажму на него, а потом выберу, куда провести линию.' },
}

const missionLines: Record<Mission['mechanic'], readonly [MascotLine, MascotLine]> = {
  mail: [
    { speaker: 'piko', text: 'На почте новое письмо. Я открыл конверт в макете, чтобы мы могли спокойно его изучить.' },
    { speaker: 'lira', text: 'Сравни, от кого пришло письмо и чего от тебя хотят.' },
  ],
  chat: [
    { speaker: 'shum', text: 'Тебе написали. Отвечать прямо сейчас или сначала проверить?' },
    { speaker: 'lira', text: 'Выбери реплику и посмотри, как отреагирует собеседник.' },
  ],
  password: [
    { speaker: 'piko', text: 'Попробуем вымышленную фразу и посмотрим, какие свойства у неё получатся.' },
    { speaker: 'lira', text: 'Для примера придумай новую фразу специально для тренажёра.' },
  ],
  privacy: [
    { speaker: 'shum', text: 'Приложение собрало целый список запросов. Зачем ему столько переключателей?' },
    { speaker: 'piko', text: 'Посмотрим, какая функция нам нужна именно сейчас.' },
  ],
  spot: [
    { speaker: 'lira', text: 'Осмотри макет целиком. Подсказка может быть в любой его части.' },
    { speaker: 'piko', text: 'Я буду сравнивать детали, прежде чем отмечать их.' },
  ],
}

export function GameComic({ game }: { game: MiniGame }) {
  return <ComicPanel key={game.id} scene={game.id} lines={[gameLines[game.mode], gameReplies[game.mode]]} eager />
}

export function MissionComic({ mission, locked }: { mission: Mission; locked: boolean }) {
  const lockedLine: MascotLine = { speaker: 'lira', text: 'Я пока готовлю эту миссию. До нужного уровня можно потренироваться на открытых заданиях.' }
  return <ComicPanel key={`${mission.id}-${locked}`} scene={`mission-${mission.id}`}
    lines={locked ? [lockedLine] : missionLines[mission.mechanic]} eager />
}

export function QuizComic({ module, locked }: { module: string; locked: boolean }) {
  return <ComicPanel key={`${module}-${locked}`} scene={`quiz-${module}`} eager lines={locked ? [
    { speaker: 'piko', text: 'Для теста ещё нужны результаты мини-игр. Я подожду здесь.' },
  ] : [
    { speaker: 'shum', text: 'Я приготовил пять ситуаций. Посмотрим, как ты с ними справишься!' },
    { speaker: 'lira', text: 'Выбирай ответы в своём темпе. В конце мы разберём их вместе.' },
  ]} />
}
