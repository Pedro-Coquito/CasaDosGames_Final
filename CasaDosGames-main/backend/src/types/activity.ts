import type { ObjectId } from 'mongodb'

export const ACTIVITY_ACTIONS = [
  'game.created',
  'game.updated',
  'game.deleted',
  'auth.login',
  'auth.login_failed',
] as const

export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number]

export type ActivityEntityType = 'game' | 'user'

export interface ActivityEntity {
  type: ActivityEntityType
  id: number | null
  title: string
}

export interface FieldChange {
  from: string
  to: string
}

/**
 * Cada ação guarda detalhes com formato próprio:
 * - game.created: gênero e plataforma, e a origem quando veio do seed.
 * - game.updated: só os campos que mudaram, com valor antigo e novo.
 * - game.deleted: cópia do jogo removido, para o histórico sobreviver à exclusão no MySQL.
 * - auth.*: nada além do e-mail, que já está em entity.title.
 * Essa variação é o motivo de o histórico morar num banco de documentos.
 */
export interface ActivityDetails {
  source?: 'seed' | 'api'
  genre?: string
  platform?: string
  changes?: Record<string, FieldChange>
  thumbnailChanged?: boolean
  snapshot?: {
    title: string
    short_description: string
    genre: string
    platform: string
    game_url: string
  }
}

export interface ActivityDocument {
  _id?: ObjectId
  action: ActivityAction
  entity: ActivityEntity
  actor: string | null
  details: ActivityDetails
  createdAt: Date
}

export interface Activity {
  id: string
  action: ActivityAction
  entity: ActivityEntity
  actor: string | null
  details: ActivityDetails
  createdAt: string
}

export interface ActivityInput {
  action: ActivityAction
  entity: ActivityEntity
  actor?: string | null
  details?: ActivityDetails
}

export interface ListActivitiesQuery {
  page: number
  limit: number
  action: ActivityAction | ''
  gameId?: number
  search: string
}

export interface ActivityFilter {
  action: ActivityAction | ''
  gameId?: number
  search: string
}

export interface PaginatedActivities {
  data: Activity[]
  total: number
  page: number
  limit: number
  totalPages: number
}
