import { ArrowLeft, ArrowRight, Check, CircleCheck, ClipboardList, RotateCcw, ShieldAlert } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { errorMessage, requestId } from '../api'
import { Crumb, ErrorState, PageTitle } from '../components/common'
import { Button } from '../components/ui/button'
import { MascotSpeech, TrialSpeech } from '../components/mascots'
import type { Attempt, Catalog, MiniGame, Mission, Progress, Question, Submission } from '../model'
import { GameComic, MissionComic, QuizComic } from './activity-comics'
import { GameBoard, GameBrief, gameModeNames } from './game-board'
import { decisionActions, networkSources, usesDecisions, type Decisions } from './visual-games'
import { GameArt } from './game-art'
import { MechanicsLabel } from './library'
import { ChatSimulator, Choices, MailSimulator, PasswordSimulator, PrivacySimulator, SpotSimulator } from './simulators'

type Submit = (submission: Submission) => Promise<Attempt>
type Answers = Record<string, string[]>

function Review({ attempt, questions, retry, back, backLabel, guided = false, next, game }: {
  attempt: Attempt; questions: Question[]; retry: () => void; back: string; backLabel: string
  guided?: boolean; next?: { to: string; label: string }; game?: MiniGame
}) {
  const { result } = attempt
  return <section className="review" aria-live="polite" tabIndex={-1} ref={element => element?.focus()}>
    <div className={`panel review-summary ${result.passed ? 'passed' : 'try-again'}`}>
      {result.passed ? <CircleCheck size={34} /> : <ShieldAlert size={34} />}
      <div><h2>{result.passed ? 'Задание пройдено' : 'Есть что разобрать'}</h2>
        <p>Правильных решений: {result.score} из {result.total} {result.xp_awarded ? ` · +${result.xp_awarded} XP` : ''}</p>
        {result.passed && !result.xp_awarded && <small>Награда за эту активность уже получена.</small>}</div>
    </div>
    {guided && <MascotSpeech id={result.passed ? 'lira' : 'piko'}>{result.passed
      ? 'Отличная работа! Ты помог команде обойти ловушку Шума.'
      : 'Разберём выбор вместе. Ниже видно, что сработало и что можно изменить.'}</MascotSpeech>}
    {result.feedback.map(feedback => {
      const question = questions.find(item => item.id === feedback.id)!
      const labels = (selection: string[]) => selection.map(id => question.options.find(option => option.id === id)?.label ?? id).join(question.kind === 'ordered' ? ' → ' : ', ') || 'Нет выбранных вариантов'
      const zones = game && usesDecisions(game) ? decisionActions(game) : undefined
      const perCard = game && game.kind === 'multiple'
      return <article className="panel feedback" key={feedback.id}>
        <div className={feedback.correct ? 'status-good' : 'status-warning'}>{feedback.correct ? <Check size={17} /> : <ShieldAlert size={17} />}
          {feedback.correct ? 'Верное решение' : 'Разбор ошибки'}</div>
        <h3>{'prompt' in question ? String(question.prompt) : question.title}</h3>
        {!perCard && <p><b>Ваш выбор.</b> {labels(feedback.selected)}</p>}
        {!perCard && !feedback.correct && <p><b>Правильный выбор.</b> {labels(feedback.solution)}</p>}
        {'mechanic' in question && question.mechanic === 'spot' && <>
          <p><b>Найдены.</b> {labels(feedback.solution.filter(id => feedback.selected.includes(id)))}</p>
          <p><b>Пропущены.</b> {labels(feedback.solution.filter(id => !feedback.selected.includes(id)))}</p>
        </>}
        <p>{feedback.explanation}</p>
        {(perCard || feedback.rationales) && <ul className="option-review">{question.options.map(option => {
          const picked = feedback.selected.includes(option.id)
          const expected = feedback.solution.includes(option.id)
          const action = (included: boolean) => zones ? zones[included ? 1 : 0] : included ? 'Отметить' : 'Оставить без отметки'
          return <li key={option.id}>
            {option.art && <GameArt name={option.art} />}
            <div><b>{option.label}</b>
              {perCard && <span className={picked === expected ? 'status-good' : 'status-warning'}>
                {picked === expected ? <Check size={15} /> : <ShieldAlert size={15} />}
                {picked === expected ? action(expected) : `Твой выбор: «${action(picked)}». Нужно: «${action(expected)}».`}
              </span>}
              {feedback.rationales?.[option.id] && <span>{feedback.rationales[option.id]}</span>}
            </div>
          </li>
        })}</ul>}
      </article>
    })}
    <div className="action-row"><Button asChild variant="secondary"><Link to={back}><ArrowLeft size={17} /> {backLabel}</Link></Button>
      <Button onClick={retry}><RotateCcw size={17} /> Пройти снова</Button>
      {next && result.passed && <Button asChild variant="secondary"><Link to={next.to}>{next.label} <ArrowRight size={17} /></Link></Button>}</div>
  </section>
}

function BuildReview({ attempt, retry, back, next }: {
  attempt: Attempt; retry: () => void; back: string; next?: { to: string; label: string }
}) {
  const { result } = attempt
  return <section className="review" aria-live="polite" tabIndex={-1} ref={element => element?.focus()}>
    <div className={`panel review-summary ${result.passed ? 'passed' : 'try-again'}`}>
      {result.passed ? <CircleCheck size={34} /> : <ShieldAlert size={34} />}
      <div><h2>{result.passed ? 'Задание пройдено' : 'Есть что разобрать'}</h2>
        <p>{result.passed ? 'Сборка отвечает всем критериям' : 'Часть критериев пока не выполнена'}
          {result.xp_awarded ? ` · +${result.xp_awarded} XP` : ''}</p>
      {result.passed && !result.xp_awarded && <small>Награда за эту активность уже получена.</small>}</div>
    </div>
    <MascotSpeech id={result.passed ? 'lira' : 'piko'}>{result.passed
      ? 'Замок открылся. Ты выполнил все условия.'
      : 'Посмотри, каких условий не хватило, и собери пароль ещё раз.'}</MascotSpeech>
    {result.feedback.map(feedback => <article className="panel feedback" key={feedback.id}>
      <div className={feedback.correct ? 'status-good' : 'status-warning'}>{feedback.correct ? <Check size={17} /> : <ShieldAlert size={17} />}
        {feedback.correct ? 'Критерий выполнен' : 'Критерий не выполнен'}</div>
      <h3>{feedback.requirement}</h3>
      <p>{feedback.explanation}</p>
    </article>)}
    <div className="action-row">
      <Button asChild variant="secondary"><Link to={back}><ArrowLeft size={17} /> К уроку</Link></Button>
      <Button onClick={retry}><RotateCcw size={17} /> Собрать заново</Button>
      {next && result.passed && <Button asChild variant="secondary"><Link to={next.to}>{next.label} <ArrowRight size={17} /></Link></Button>}
    </div>
  </section>
}

function useActivity(itemId: string, submit: Submit) {
  const [answers, setAnswers] = useState<Answers>({})
  const [attempt, setAttempt] = useState<Attempt>()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const last = useRef<Submission | null>(null)
  function change(id: string, value: string[]) {
    last.current = null
    setAnswers(previous => ({ ...previous, [id]: value }))
  }
  async function send(override = answers) {
    if (pending) return
    setPending(true)
    setError('')
    last.current ??= { request_id: requestId(), item_id: itemId, answers: override }
    try { setAttempt(await submit(last.current)) }
    catch (error) { setError(errorMessage(error)) }
    finally { setPending(false) }
  }
  return { answers, attempt, pending, error, change, send }
}

function MissionTraining({ mission, inbox, xp, submit, retry }: {
  mission: Mission; inbox: Mission[]; xp: number; submit: Submit; retry: () => void
}) {
  const state = useActivity(mission.id, submit)
  const current = state.answers[mission.id]
  const [branch, setBranch] = useState<number>()
  const choose = (value: string[]) => state.change(mission.id, value)
  if (state.attempt) return <Review attempt={state.attempt} questions={[mission]} retry={retry} back="/missions" backLabel="К тренажёрам" guided />
  const canAnswer = mission.mechanic !== 'chat' || branch !== undefined
  return <div className="training-layout">
    <fieldset disabled={state.pending} className="training-fieldset">
      {mission.mechanic === 'mail' && <MailSimulator mission={mission} inbox={inbox} xp={xp} />}
      {mission.mechanic === 'chat' && <ChatSimulator mission={mission} onBranch={index => { setBranch(index); choose([]) }} />}
      {mission.mechanic === 'password' && <PasswordSimulator />}
      {mission.mechanic === 'privacy' && <PrivacySimulator mission={mission} value={current ?? []} onChange={choose} />}
      {mission.mechanic === 'spot' && <SpotSimulator mission={mission} value={current} onChange={choose} />}
      {canAnswer && mission.mechanic !== 'privacy' && mission.mechanic !== 'spot' && <fieldset className="panel answer-panel">
        <legend>{mission.prompt}</legend><Choices item={mission} value={current} onChange={choose} />
      </fieldset>}
      {state.error && <p role="alert" className="inline-alert">{state.error}</p>}
      <Button disabled={!canAnswer || (mission.kind !== 'multiple' && !current?.length)}
        onClick={() => void state.send({ [mission.id]: current ?? [] })}>
        {state.pending ? 'Проверяем…' : 'Проверить решение'} <ArrowRight size={17} />
      </Button>
    </fieldset>
    <aside className="panel training-aside"><MechanicsLabel mechanic={mission.mechanic} /><h2>О задании</h2>
      <p>{mission.difficulty} уровень · {mission.xp} XP</p>
      <Button asChild variant="secondary"><Link to={`/academy/${mission.module}`}>К теории <ArrowRight size={16} /></Link></Button></aside>
  </div>
}

export function MissionPage({ catalog, progress, submit }: { catalog: Catalog; progress: Progress; submit: Submit }) {
  const { id } = useParams()
  const mission = catalog.missions.find(item => item.id === id)
  const [run, setRun] = useState(0)
  if (!mission) return <ErrorState text="Миссия не найдена." />
  return <><Crumb to="/missions" label="Тренажёры" title={mission.title} />
    <PageTitle eyebrow="Миссия" title={mission.title} description={mission.description} />
    <MissionComic mission={mission} locked={progress.xp < mission.unlock} />
    {progress.xp < mission.unlock ? <div className="panel locked-panel"><p>Миссия откроется после получения {mission.unlock} XP.</p>
      <Button asChild><Link to="/missions">Выбрать доступную миссию <ArrowRight size={17} /></Link></Button></div>
      : <MissionTraining key={`${id}-${run}`} mission={mission} inbox={catalog.missions.filter(item => item.mechanic === 'mail')}
        xp={progress.xp} submit={submit} retry={() => setRun(value => value + 1)} />}</>
}

function QuizTraining({ id, questions, submit, retry }: { id: string; questions: Question[]; submit: Submit; retry: () => void }) {
  const state = useActivity(`quiz-${id}`, submit)
  if (state.attempt) return <Review attempt={state.attempt} questions={questions} retry={retry} back={`/academy/${id}`} backLabel="К модулю" guided />
  const answered = questions.filter(question => Object.hasOwn(state.answers, question.id)).length
  return <div className="quiz-content">
    <div className="quiz-counter" role="status"><ClipboardList size={18} /> Отвечено {answered} из {questions.length}</div>
    {questions.map((question, index) => <fieldset disabled={state.pending} className="panel answer-panel" key={question.id}>
      <legend>{index + 1}. {question.title}</legend>
      <TrialSpeech moduleId={id} index={index} />
      <p className="muted input-hint">{question.kind === 'multiple' ? 'Выберите все подходящие варианты' : 'Выберите один вариант'}</p>
      <Choices item={question} value={state.answers[question.id]}
        onChange={value => state.change(question.id, value)} />
    </fieldset>)}
    {state.error && <p role="alert" className="inline-alert">{state.error}</p>}
    <Button disabled={answered < questions.length || state.pending} onClick={() => void state.send()}>
      {state.pending ? 'Проверяем…' : 'Завершить мини-игру-тест'} <ArrowRight size={17} />
    </Button>
  </div>
}

export function QuizPage({ catalog, progress, submit }: { catalog: Catalog; progress: Progress; submit: Submit }) {
  const { id } = useParams()
  const module = catalog.modules.find(item => item.id === id)
  const [run, setRun] = useState(0)
  if (!module) return <ErrorState text="Тест не найден." />
  const locked = !catalog.games.filter(game => game.module === id).every(game => progress.completed.includes(game.id))
  return <><Crumb to={`/academy/${module.id}`} label={module.title} title="Мини-игра-тест" />
    <PageTitle eyebrow="Проверка знаний" title={module.title} description="Мини-игра-тест после урока: 5 вопросов. Для прохождения нужно 4 правильных ответа." />
    <QuizComic module={module.id} locked={locked} />
    {locked ? <div className="panel locked-panel"><p>Сначала пройдите все мини-игры урока — после этого откроется мини-игра-тест кампании.</p>
      <Button asChild><Link to={`/academy/${id}`}>Вернуться к уроку <ArrowLeft size={17} /></Link></Button></div>
      : <QuizTraining key={`${id}-${run}`} id={module.id} questions={module.questions} submit={submit} retry={() => setRun(value => value + 1)} />}</>
}

function GameTraining({ game, next, submit, retry }: {
  game: MiniGame; next?: MiniGame; submit: Submit; retry: () => void
}) {
  const state = useActivity(game.id, submit)
  const [decisions, setDecisions] = useState<Decisions>({})
  const selected = state.answers[game.id] ?? []
  const ready = usesDecisions(game) ? Object.keys(decisions).length === game.options.length
    : game.mode === 'route' ? selected.length === game.options.length
      : game.mode === 'network-map' ? selected.length === networkSources(game).length
        : selected.length > 0
  const back = `/academy/${game.module}#section-${game.section}`
  const onward = next ? { to: `/academy/${game.module}/games/${next.id}`, label: 'Следующая мини-игра' } : undefined
  function decide(id: string, value: 'left' | 'right') {
    const updated = { ...decisions, [id]: value }
    setDecisions(updated)
    state.change(game.id, game.options.filter(option => updated[option.id] === 'right').map(option => option.id))
  }
  if (state.attempt) {
    if (game.mode === 'build') return <BuildReview attempt={state.attempt} retry={retry} back={back} next={onward} />
    return <Review attempt={state.attempt} questions={[game]} retry={retry} guided back={back} backLabel="К уроку" next={onward} game={game} />
  }
  return <div className="training-layout game-layout">
    <fieldset className="training-fieldset" disabled={state.pending}>
      <legend className="sr-only">Игровое поле</legend>
      <GameBoard game={game} selected={selected} onChange={value => state.change(game.id, value)}
        decisions={decisions} onDecide={decide} onReset={() => state.change(game.id, [])} />
      {state.error && <p role="alert" className="inline-alert">{state.error}</p>}
      <Button disabled={!ready} onClick={() => void state.send()}>
        {state.pending ? 'Проверяем…' : 'Проверить решение'} <ArrowRight size={17} />
      </Button>
    </fieldset>
    <GameBrief game={game} ready={ready} />
  </div>
}

export function GamePage({ catalog, submit }: { catalog: Catalog; submit: Submit }) {
  const { id, gameId } = useParams()
  const [run, setRun] = useState(0)
  const module = catalog.modules.find(item => item.id === id)
  const game = catalog.games.find(item => item.id === gameId && item.module === id)
  if (!module || !game) return <ErrorState text="Мини-игра не найдена." />
  const games = catalog.games.filter(item => item.module === id && item.section === game.section)
  const next = games[games.indexOf(game) + 1]
  return <>
    <Crumb to={`/academy/${id}#section-${game.section}`} label={module.lesson[game.section].title} title={game.title} />
    <PageTitle eyebrow={gameModeNames[game.mode]} title={game.title} description={`Мини-игра ${games.indexOf(game) + 1} из ${games.length} · +${game.xp} XP за первое прохождение`} />
    <GameComic game={game} />
    <GameTraining key={`${gameId}-${run}`} game={game} next={next} submit={submit} retry={() => setRun(value => value + 1)} />
  </>
}
