import { ArrowRight, BookOpen, Check, ClipboardList, ExternalLink, Lock } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { Crumb, EmptyState, ErrorState, mechanicIcons, mechanicNames, ModuleTile, PageTitle } from '../components/common'
import { PageComic } from '../components/comic'
import { Dialogue, MascotSpeech } from '../components/mascots'
import { gameModeIcons, gameModeNames } from './game-board'
import { Button } from '../components/ui/button'
import { activityIds, type Catalog, type Mechanic, type Mission, type Progress } from '../model'

type LibraryProps = { catalog: Catalog; progress: Progress }

export function Academy({ catalog, progress }: LibraryProps) {
  return <>
    <PageTitle eyebrow="Обучение" title="Академия" description="Изучите теорию, примените её в тренажёре и проверьте знания в тесте." />
    <PageComic scene="academy" />
    <div className="academy-grid">{catalog.modules.map(module => {
      const ids = activityIds(catalog, module.id)
      return <ModuleTile module={module} key={module.id} count={ids.length}
        completed={ids.filter(id => progress.completed.includes(id)).length} />
    })}</div>
  </>
}

export function MissionTile({ mission, progress }: { mission: Mission; progress: Progress }) {
  const Icon = mechanicIcons[mission.mechanic]
  const locked = progress.xp < mission.unlock
  const completed = progress.completed.includes(mission.id)
  return <article className={`mission-tile ${locked ? 'mission-locked' : ''}`}>
    <div className="tile-top"><span className="icon-tile"><Icon size={20} /></span><span className="tag">{mechanicNames[mission.mechanic]}</span></div>
    <h3>{mission.title}</h3><p>{mission.description}</p>
    <div className="mission-meta"><span>{mission.difficulty}</span><span>{mission.xp} XP</span></div>
    <div className="mission-action">{locked ? <span className="lock-label"><Lock size={15} /> Откроется с {mission.unlock} XP</span>
      : <Button asChild variant="secondary"><Link to={`/missions/${mission.id}`}>{completed ? <>Повторить <Check size={16} /></> : <>Открыть <ArrowRight size={16} /></>}</Link></Button>}</div>
  </article>
}
export function MissionList({ catalog, progress }: LibraryProps) {
  const [params, setParams] = useSearchParams()
  const requested = params.get('type') ?? 'all'
  const chosen = Object.hasOwn(mechanicNames, requested) ? requested : 'all'
  const topic = params.get('topic') ?? 'all'
  const missions = catalog.missions.filter(mission => (chosen === 'all' || mission.mechanic === chosen)
    && (topic === 'all' || mission.module === topic))
  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value === 'all') next.delete(key)
    else next.set(key, value)
    setParams(next)
  }
  return <>
    <PageTitle eyebrow="Практика" title="Тренажёры" description="Решайте ситуации в учебных интерфейсах и получайте разбор своих действий." />
    <PageComic scene="missions" />
    <div className="filters"><div className="filter-pills" aria-label="Тип тренажёра">
      {[['all', 'Все'], ...Object.entries(mechanicNames)].map(([key, label]) =>
        <button type="button" key={key} aria-pressed={chosen === key} onClick={() => setFilter('type', key)}>{label}</button>)}
    </div><label className="select-label">Тема <select value={topic} onChange={event => setFilter('topic', event.target.value)}>
      <option value="all">Все темы</option>{catalog.modules.map(module => <option key={module.id} value={module.id}>{module.title}</option>)}
    </select></label></div>
    {missions.length ? <div className="mission-grid">{missions.map(mission => <MissionTile key={mission.id} mission={mission} progress={progress} />)}</div>
      : <EmptyState>В этом сочетании фильтров нет миссий.</EmptyState>}
  </>
}
export function Lesson({ catalog, progress }: LibraryProps) {
  const { id } = useParams()
  const { hash } = useLocation()
  useEffect(() => {
    if (hash.startsWith('#section-')) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash, id])
  const module = catalog.modules.find(item => item.id === id)
  if (!module) return <ErrorState text="Учебный модуль не найден." />
  const missions = catalog.missions.filter(item => item.module === id)
  return <>
    <Crumb to="/academy" label="Академия" title={module.title} />
    <PageTitle eyebrow="Теория и мини-игры" title={module.title} description={module.subtitle} />
    <div className="lesson-layout">
      <article className="panel lesson-content">
        <MascotSpeech id="lira">Прочитайте блок, затем помогите нам с Пико пройти мини-игры по его теме.</MascotSpeech>
        {module.lesson.map((section, index) => {
          const games = catalog.games.filter(game => game.module === id && game.section === index)
          const completed = games.filter(game => progress.completed.includes(game.id)).length
          return <section key={section.title} id={`section-${index}`} className="lesson-chapter">
            <h2>{section.title}</h2>
            {section.body.split('\n\n').map((paragraph, order) => <p key={order}>{paragraph}</p>)}
            {section.dialogue.length > 0 && <Dialogue scene={`lesson-${module.id}-${index + 1}`} lines={section.dialogue} />}
            <div className="lesson-game-heading"><h3>Мини-игры урока</h3>
              <span>{completed === games.length ? 'Все игры пройдены' : `Пройдено ${completed} из ${games.length}`}</span></div>
            <div className="lesson-games">{games.map(game => {
              const Icon = gameModeIcons[game.mode]
              const won = progress.completed.includes(game.id)
              return <Link key={game.id} to={`/academy/${id}/games/${game.id}`} className="lesson-game-link">
                <span className="icon-tile"><Icon size={20} /></span>
                <span><b>{game.title}</b><small>{gameModeNames[game.mode]} · {won ? 'Пройдено' : `+${game.xp} XP`}</small></span>
                {won ? <Check size={17} className="good-icon" /> : <ArrowRight size={17} />}
              </Link>
            })}</div>
          </section>
        })}
        <a className="source-link" href={module.source[1]} target="_blank" rel="noreferrer"><ExternalLink size={16} /> {module.source[0]}</a>
      </article>
      <aside className="panel lesson-index"><h2><BookOpen size={19} /> В этом модуле</h2>
        {module.lesson.map(section => <a href={`#section-${module.lesson.indexOf(section)}`} key={section.title}>{section.title}</a>)}
        {catalog.games.filter(game => game.module === id).every(game => progress.completed.includes(game.id))
          ? <Button asChild><Link to={`/academy/${id}/quiz`}><ClipboardList size={17} /> Пройти мини-игру-тест</Link></Button>
          : <span className="lock-label"><Lock size={15} /> Мини-игра-тест откроется после всех мини-игр урока</span>}
        <p>5 вопросов · от 4 правильных ответов · +60 XP</p>
      </aside>
    </div>
    <section className="content-section"><h2>Практические задания</h2><div className="mission-grid">{missions.map(mission =>
      <MissionTile key={mission.id} mission={mission} progress={progress} />)}</div></section>
  </>
}

export function MechanicsLabel({ mechanic }: { mechanic: Mechanic }) {
  const Icon = mechanicIcons[mechanic]
  return <span className="tag"><Icon size={15} /> {mechanicNames[mechanic]}</span>
}
