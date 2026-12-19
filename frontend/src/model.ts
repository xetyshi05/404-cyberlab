export type Option = { id: string; label: string }
export type Question = { id: string; title: string; options: Option[]; kind: 'single' | 'multiple' | 'situation' | 'ordered' }
export type Module = {
  id: string; title: string; subtitle: string; icon: string; color: string
  lesson: [string, string][]; source: [string, string]; questions: Question[]
}
export type Mechanic = 'mail' | 'chat' | 'password' | 'privacy' | 'spot'
export type Mission = Question & {
  module: string; mechanic: Mechanic; description: string; prompt: string; difficulty: string
  unlock: number; xp: number
  data: {
    sender?: string; subject?: string; body?: string; attachment?: string; address?: string
    actor?: string; message?: string; branches?: [string, string][]
    app?: string; site?: string; headline?: string; price?: string
  }
}
export type MiniGame = Question & {
  module: string; section: number; mode: 'scan' | 'route' | 'choice'
  scene: string; setup: string; prompt: string; hint: string; xp: number
}
export type Achievement = { id: string; title: string; description: string; metric: string; threshold: number }
export type Catalog = { modules: Module[]; missions: Mission[]; games: MiniGame[]; achievements: Achievement[] }
export type User = { id: string; email: string | null; name: string; demo: boolean }
export type Answer = { id: string; correct: boolean; selected: string[]; solution: string[]; explanation: string; rationales?: Record<string, string> }
export type Result = {
  item_id: string; module: string; title: string; score: number; total: number
  passed: boolean; possible_xp: number; xp_awarded: number; feedback: Answer[]
}
export type Attempt = { result: Result; created: string }
export type Progress = {
  xp: number; completed: string[]; achievements: string[]; history: Attempt[]
  best: Record<string, number>; correct: number; total: number
}
export type Submission = { request_id: string; item_id: string; answers: Record<string, string[]> }

export const emptyProgress: Progress = {
  xp: 0, completed: [], achievements: [], history: [], best: {}, correct: 0, total: 0,
}

export const levels = [
  { xp: 0, name: 'Новичок' }, { xp: 75, name: 'Цифровой стажёр' },
  { xp: 160, name: 'Киберразведчик' }, { xp: 300, name: 'Цифровой защитник' },
  { xp: 520, name: 'Киберэксперт' },
]
export function levelFor(xp: number) {
  const index = levels.findLastIndex(level => xp >= level.xp)
  return { number: index + 1, title: levels[index].name, next: levels[index + 1]?.xp }
}
export function activityIds(catalog: Catalog, moduleId: string) {
  return [...catalog.missions, ...catalog.games].filter(item => item.module === moduleId).map(item => item.id).concat(`quiz-${moduleId}`)
}
export function guestAttempt(progress: Progress, result: Result, catalog: Catalog) {
  const newWin = result.passed && !progress.completed.includes(result.item_id)
  const completed = newWin ? [...progress.completed, result.item_id] : progress.completed
  const metrics: Record<string, number> = { wins: completed.length, spot: 0, quizzes: 0, games: 0 }
  for (const id of completed) {
    const mission = catalog.missions.find(item => item.id === id)
    const moduleId = mission?.module ?? catalog.games.find(item => item.id === id)?.module ?? id.replace(/^quiz-/, '')
    metrics[moduleId] = (metrics[moduleId] ?? 0) + 1
    if (mission?.mechanic === 'spot') metrics.spot++
    if (id.startsWith('quiz-')) metrics.quizzes++
    if (id.startsWith('game-')) metrics.games++
  }
  const attempt = {
    created: new Date().toISOString(),
    result: { ...result, xp_awarded: newWin ? result.possible_xp : 0 },
  }
  const next = {
    xp: progress.xp + attempt.result.xp_awarded,
    achievements: catalog.achievements.filter(item => (metrics[item.metric] ?? 0) >= item.threshold).map(item => item.id),
    completed, history: [attempt, ...progress.history].slice(0, 30),
    correct: progress.correct + result.score, total: progress.total + result.total,
    best: { ...progress.best, [result.item_id]: Math.max(progress.best[result.item_id] ?? 0, result.score / result.total) },
  }
  return { attempt, next }
}

export function activityPath(id: string, module: string) {
  if (id.startsWith('quiz-')) return `/academy/${module}/quiz`
  if (id.startsWith('game-')) return `/academy/${module}/games/${id}`
  return `/missions/${id}`
}
