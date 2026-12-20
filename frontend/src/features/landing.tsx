import { ArrowDown, ArrowRight, BookOpen, ChevronRight, CircleCheck, FlaskConical, Gauge } from 'lucide-react'
import { LazyMotion, MotionConfig, domAnimation, m } from 'motion/react'
import { Link } from 'react-router-dom'
import { Brand, ModuleTile, mechanicIcons, mechanicNames } from '../components/common'
import { PageComic } from '../components/comic'
import { MascotCast } from '../components/mascots'
import { Button } from '../components/ui/button'
import type { Mechanic } from '../model'

const topics = [
  { id: 'accounts', title: 'Пароли и аккаунты', subtitle: 'Уникальные пароли, менеджеры и второй фактор.', icon: 'key', color: 'violet' },
  { id: 'phishing', title: 'Фишинг и обман', subtitle: 'Подозрительные письма, ссылки и сообщения.', icon: 'mail', color: 'blue' },
  { id: 'privacy', title: 'Цифровая приватность', subtitle: 'Личные данные и разрешения приложений.', icon: 'eye', color: 'mint' },
  { id: 'devices', title: 'Устройства и сеть', subtitle: 'Безопасные подключения и защита устройств.', icon: 'wifi', color: 'gold' },
]

const mechanicDescriptions: [Mechanic, string][] = [
  ['mail', 'Проверьте адрес отправителя и решите, что сделать с письмом.'],
  ['chat', 'Выберите ответ, узнайте реакцию собеседника и примите решение.'],
  ['password', 'Разберите длину и предсказуемость вымышленного пароля.'],
  ['privacy', 'Оставьте приложению только необходимые разрешения.'],
  ['spot', 'Отметьте тревожные детали в макете сайта или сети.'],
]

export function Landing({ themeControl }: { themeControl: React.ReactNode }) {
  return <MotionConfig reducedMotion="user"><LazyMotion features={domAnimation} strict><div className="landing">
    <header className="landing-header"><div className="landing-width landing-nav">
      <Brand /><nav aria-label="Главное меню"><a href="#team">Команда</a><a href="#topics">Академия</a><a href="#simulators">Тренажёры</a></nav>
      <div className="nav-actions">{themeControl}<Button asChild variant="secondary"><Link to="/auth">Войти <ChevronRight size={16} /></Link></Button></div>
    </div></header>
    <main id="main">
      <section className="landing-width hero">
        <m.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .35 }} className="hero-copy">
          <div className="overline hero-label"><FlaskConical size={15} /> Учебная лаборатория по кибербезопасности</div>
          <h1>Кибербезопасность<br /> <span>начинается с тебя.</span></h1>
          <p>Проверьте подозрительное письмо, настройте приватность и научитесь защищать аккаунты. Тренируйтесь в симуляциях и разбирайте каждое решение.</p>
          <div className="hero-actions"><Button asChild><Link to="/auth?mode=register">Начать обучение <ArrowRight size={19} /></Link></Button>
            <Button asChild variant="secondary"><a href="#simulators">Смотреть тренажёры <ArrowDown size={16} /></a></Button></div>
          <div className="hero-note"><CircleCheck size={16} /> Прогресс сохраняется в вашем аккаунте</div>
        </m.div>
        <PageComic scene="welcome" className="hero-comic" />
      </section>
      <div className="landing-width feature-strip">
        <div><BookOpen size={22} /><span><b>Теория на примерах</b><small>4 темы из повседневной жизни</small></span></div>
        <div><FlaskConical size={22} /><span><b>Практика в игре</b><small>41 мини-игра и 12 миссий</small></span></div>
        <div><Gauge size={22} /><span><b>Видимый прогресс</b><small>XP, достижения и карта навыков</small></span></div>
      </div>
      <section className="landing-width landing-section" id="team">
        <div className="section-lead"><div><div className="overline">Маскоты</div><h2>Команда лаборатории</h2></div>
          <Button asChild variant="ghost"><Link to="/academy">Играть с командой <ArrowRight size={17} /></Link></Button></div>
        <MascotCast />
      </section>
      <section className="landing-width landing-section" id="topics">
        <div className="section-lead"><div><div className="overline">Академия</div><h2>Чему вы научитесь</h2></div>
          <Button asChild variant="ghost"><Link to="/academy">Открыть академию <ArrowRight size={17} /></Link></Button></div>
        <div className="topic-grid">{topics.map(topic => <ModuleTile key={topic.id} module={topic} />)}</div>
      </section>
      <section className="landing-width landing-section landing-mechanics" id="simulators">
        <div className="section-lead"><div><div className="overline">Тренажёры</div><h2>Проверьте своё решение</h2></div>
          <Button asChild variant="ghost"><Link to="/missions">Все миссии <ArrowRight size={17} /></Link></Button></div>
        <div className="mechanic-grid">{mechanicDescriptions.map(([mechanic, description]) => {
          const Icon = mechanicIcons[mechanic]
          return <Link to={`/missions?type=${mechanic}`} key={mechanic} className="mechanic-card">
            <Icon size={22} /><h3>{mechanicNames[mechanic]}</h3><p>{description}</p>
          </Link>
        })}</div>
      </section>
      <section className="landing-width end-cta"><div><h2>Готовы к первой миссии?</h2><p>Начните с подозрительного письма или выберите другую тему.</p></div>
        <Button asChild><Link to="/missions/mail-inbox">Открыть первую миссию <ArrowRight size={19} /></Link></Button>
      </section>
    </main>
    <footer className="landing-width landing-footer"><Brand /><span>Команда «404» · СКФ МТУСИ</span><Link to="/auth?mode=register">Создать аккаунт <ArrowRight size={15} /></Link></footer>
  </div></LazyMotion></MotionConfig>
}
