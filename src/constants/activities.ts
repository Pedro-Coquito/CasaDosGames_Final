import type { ActivityAction } from '../types/activity'

export const ACTION_LABELS: Record<ActivityAction, string> = {
  'game.created': 'Cadastro',
  'game.updated': 'Edição',
  'game.deleted': 'Exclusão',
  'auth.login': 'Login',
  'auth.login_failed': 'Login recusado',
}

export const ACTION_OPTIONS = Object.entries(ACTION_LABELS) as [ActivityAction, string][]

export const FIELD_LABELS: Record<string, string> = {
  title: 'Título',
  short_description: 'Descrição',
  genre: 'Gênero',
  platform: 'Plataforma',
  game_url: 'Link oficial',
}

export const HISTORY_PAGE_SIZE = 10
