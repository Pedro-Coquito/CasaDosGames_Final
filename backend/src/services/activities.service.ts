import { AppError } from '../errors/app-error.ts'
import * as activitiesRepository from '../repositories/activities.repository.ts'
import type {
  ActivityDetails,
  ActivityDocument,
  ActivityInput,
  FieldChange,
  ListActivitiesQuery,
  PaginatedActivities,
} from '../types/activity.ts'
import type { Game } from '../types/game.ts'

function isMongoUnavailable(error: unknown): boolean {
  const name = error instanceof Error ? error.name : ''
  return (
    name === 'MongoServerSelectionError' || name === 'MongoNetworkError' || name === 'MongoNotConnectedError'
  )
}

function toDocument(input: ActivityInput, createdAt = new Date()): ActivityDocument {
  return {
    action: input.action,
    entity: input.entity,
    actor: input.actor ?? null,
    details: input.details ?? {},
    createdAt,
  }
}

/**
 * Grava um evento no MongoDB depois que a operação principal já foi confirmada no MySQL.
 * Se o MongoDB falhar aqui, o jogo continua salvo: a resposta não vira 500 por causa do log,
 * mas a falha aparece no console da API para ser investigada.
 */
export async function recordActivity(input: ActivityInput): Promise<void> {
  try {
    await activitiesRepository.insert(toDocument(input))
  } catch (error) {
    console.error(`[activities] Não foi possível registrar ${input.action} no MongoDB.`, error)
  }
}

export async function recordSeededGames(games: Game[]): Promise<number> {
  const createdAt = new Date()
  const documents = games.map((game) =>
    toDocument(
      {
        action: 'game.created',
        entity: { type: 'game', id: game.id, title: game.title },
        actor: null,
        details: { source: 'seed', genre: game.genre, platform: game.platform },
      },
      createdAt,
    ),
  )
  return activitiesRepository.insertMany(documents)
}

const TRACKED_FIELDS = ['title', 'short_description', 'genre', 'platform', 'game_url'] as const

/** Compara o jogo antes e depois da edição e guarda só o que mudou. */
export function diffGame(before: Game, after: Game): ActivityDetails {
  const changes: Record<string, FieldChange> = {}
  for (const field of TRACKED_FIELDS) {
    if (before[field] !== after[field]) {
      changes[field] = { from: before[field], to: after[field] }
    }
  }

  const details: ActivityDetails = { source: 'api', changes }
  if (before.thumbnail !== after.thumbnail) details.thumbnailChanged = true
  return details
}

export async function listActivities(query: ListActivitiesQuery): Promise<PaginatedActivities> {
  const page = query.page
  const limit = query.limit
  const filter = {
    action: query.action,
    gameId: query.gameId,
    search: query.search.trim(),
  }

  try {
    const [total, data] = await Promise.all([
      activitiesRepository.countFiltered(filter),
      activitiesRepository.findFiltered({ ...filter, limit, skip: (page - 1) * limit }),
    ])
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit)
    return { data, total, page, limit, totalPages }
  } catch (error) {
    if (isMongoUnavailable(error)) {
      throw new AppError('O histórico está indisponível no momento. Confira se o MongoDB está rodando.', 503)
    }
    throw error
  }
}
