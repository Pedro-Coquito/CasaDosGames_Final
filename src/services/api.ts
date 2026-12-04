import { API_URL } from '../constants/catalog'
import type { ActivitiesQuery, PaginatedActivities } from '../types/activity'
import type { Game, GameInput, GamesPageQuery, PaginatedGames } from '../types/game'
import type { LoginResult } from '../types/user'
import { clearSession, readSession } from '../utils/session'

interface ApiErrorBody {
  message?: string
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response

  const session = readSession()
  const headers: HeadersInit = {
    ...(options?.body ? { 'Content-Type': 'application/json' } : {}),
    ...(session ? { Authorization: `Bearer ${session.token}` } : {}),
    ...options?.headers,
  }

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    })
  } catch {
    throw new Error('Não foi possível conectar à API. Confira se o Fastify está rodando na porta 3333.')
  }

  if (response.status === 204) {
    return undefined as T
  }

  // Token vencido ou inválido: limpa a sessão e volta para o login (exceto na própria tela de login).
  if (response.status === 401 && path !== '/auth/login') {
    clearSession()
    window.location.assign('/login?sessao=expirada')
    throw new Error('Sua sessão expirou. Faça login novamente.')
  }

  const data = (await response.json().catch(() => ({}))) as T & ApiErrorBody

  if (!response.ok) {
    throw new Error(data.message || 'A API recusou a operação.')
  }

  return data
}

/** Busca só os jogos com esses ids (favoritos). A API aceita até 100 por chamada. */
export function fetchGamesByIds(ids: number[]): Promise<Game[]> {
  if (ids.length === 0) return Promise.resolve([])
  return request<Game[]>(`/games/by-ids?ids=${ids.slice(0, 100).join(',')}`)
}

/** Total do catálogo, calculado com COUNT no MySQL (a página pedida tem 1 item). */
export async function fetchGamesTotal(): Promise<number> {
  const page = await fetchPaginatedGames({ page: 1, limit: 1 })
  return page.total
}

export function fetchPaginatedGames(query: GamesPageQuery = {}): Promise<PaginatedGames> {
  const params = new URLSearchParams()
  params.set('page', String(query.page ?? 1))
  params.set('limit', String(query.limit ?? 10))
  params.set('search', query.search ?? '')
  params.set('sort', query.sort ?? 'title-asc')
  if (query.genre) params.set('genre', query.genre)

  return request<PaginatedGames>(`/games/paginated?${params.toString()}`)
}

export function fetchGame(id: number): Promise<Game> {
  return request<Game>(`/games/${id}`)
}

export function createGame(input: GameInput): Promise<Game> {
  return request<Game>('/games', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function updateGame(id: number, input: GameInput): Promise<Game> {
  return request<Game>(`/games/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  })
}

export function deleteGame(id: number): Promise<void> {
  return request<void>(`/games/${id}`, { method: 'DELETE' })
}

export function login(email: string, password: string): Promise<LoginResult> {
  return request<LoginResult>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function fetchActivities(query: ActivitiesQuery = {}): Promise<PaginatedActivities> {
  const params = new URLSearchParams()
  params.set('page', String(query.page ?? 1))
  params.set('limit', String(query.limit ?? 10))
  if (query.action) params.set('action', query.action)
  if (query.search) params.set('search', query.search)
  if (query.gameId) params.set('gameId', String(query.gameId))

  return request<PaginatedActivities>(`/activities?${params.toString()}`)
}
