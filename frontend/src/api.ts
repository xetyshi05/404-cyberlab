import { useQuery } from '@tanstack/react-query'
import type { Catalog, Progress, User } from './model'

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message) }
}
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method, credentials: 'same-origin',
    headers: method === 'GET' ? undefined : { 'Content-Type': 'application/json', 'X-CSRF-Token': 'cyberlab' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!response.ok) {
    const error = await response.json().catch(() => undefined)
    throw new ApiError(response.status, typeof error?.detail === 'string' ? error.detail : 'Сервис временно недоступен.')
  }
  return response.status === 204 ? undefined as T : response.json()
}
export function useCatalog() {
  return useQuery({ queryKey: ['catalog'], queryFn: () => api<Catalog>('/catalog'), staleTime: 300_000 })
}
export function useUser() {
  return useQuery({
    queryKey: ['user'],
    queryFn: () => api<User>('/me').catch(error => {
      if (error instanceof ApiError && error.status === 401) return null
      throw error
    }),
  })
}
export function useAccountProgress(user?: User | null) {
  return useQuery({ queryKey: ['progress', user?.id], queryFn: () => api<Progress>('/progress'), enabled: Boolean(user) })
}
export function requestId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-')
}
export function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : 'Не удалось связаться с сервером. Попробуйте ещё раз.'
}
