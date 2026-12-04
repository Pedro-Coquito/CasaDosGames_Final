export type ActivityAction =
  'game.created' | 'game.updated' | 'game.deleted' | 'auth.login' | 'auth.login_failed'

export interface FieldChange {
  from: string
  to: string
}

export interface Activity {
  id: string
  action: ActivityAction
  entity: {
    type: 'game' | 'user'
    id: number | null
    title: string
  }
  actor: string | null
  details: {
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
  createdAt: string
}

export interface PaginatedActivities {
  data: Activity[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface ActivitiesQuery {
  page?: number
  limit?: number
  action?: ActivityAction | ''
  search?: string
  gameId?: number
}
