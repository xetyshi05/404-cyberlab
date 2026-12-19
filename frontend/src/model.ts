export type Option = { id: string; label: string; value?: string; icon?: string; x?: number; y?: number; w?: number; h?: number; nodes?: [string, string] }
export type Question = { id: string; title: string; options: Option[]; kind: 'single' | 'multiple' | 'situation' | 'ordered' }
export type MascotLine = { speaker: 'lira' | 'piko' | 'shum'; text: string }
export type LessonSection = { title: string; body: string; dialogue: MascotLine[] }
export type Module = {
  id: string; title: string; subtitle: string; icon: string; color: string
  lesson: LessonSection[]; source: [string, string]; questions: Question[]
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
export type MiniGamePart = { id: string; label: string; value: string }
export type BuildRules = {
  min_length: number; min_parts: number
  require_digit: boolean; require_symbol: boolean; forbid_ids: string[]
}
export type MapNode = { id: string; label: string; icon: string; x: number; y: number; danger?: boolean }
export type MiniGame = Question & {
  module: string; section: number
  mode: 'scan' | 'route' | 'choice' | 'sort' | 'build'
    | 'friend-catch' | 'profile-builder' | 'banner-defense' | 'privacy-reveal' | 'network-map'
  scene: string; setup: string; prompt: string; hint: string; xp: number
  zones?: [string, string]; rules?: BuildRules; nodes?: MapNode[]
}
export type Achievement = { id: string; title: string; description: string; metric: string; threshold: number }
export type Catalog = { modules: Module[]; missions: Mission[]; games: MiniGame[]; achievements: Achievement[] }
export type User = { id: string; email: string | null; name: string; demo: boolean }
export type Answer = { id: string; correct: boolean; selected: string[]; solution: string[]; explanation: string; rationales?: Record<string, string>; requirement?: string }
export type Result = {
  item_id: string; module: string; title: string; score: number; total: number
  passed: boolean; possible_xp: number; xp_awarded: number; feedback: Answer[]
  assembled?: string
}
export type Attempt = { result: Result; created: string }
export type Progress = {
  xp: number; completed: string[]; achievements: string[]; history: Attempt[]
  best: Record<string, number>; correct: number; total: number
}
export type Submission = { request_id: string; item_id: string; answers: Record<string, string[]> }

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
export function activityPath(id: string, module: string) {
  if (id.startsWith('quiz-')) return `/academy/${module}/quiz`
  if (id.startsWith('game-')) return `/academy/${module}/games/${id}`
  return `/missions/${id}`
}
