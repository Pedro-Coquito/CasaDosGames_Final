import { isDuplicateKeyError } from '../database/mysql-errors.ts'
import { AppError } from '../errors/app-error.ts'
import * as gamesRepository from '../repositories/games.repository.ts'
import type { Game, GameInput, ListGamesQuery, PaginatedGames } from '../types/game.ts'
import { diffGame, recordActivity } from './activities.service.ts'

const DUPLICATE_TITLE = 'Já existe um jogo com esse título.'

function isHttpUrl(value: string): boolean {
  return value.startsWith('https://') || value.startsWith('http://')
}

export function normalizeGameInput(input: GameInput): Required<GameInput> {
  const title = input.title.trim()
  const shortDescription = input.short_description.trim()
  const genre = input.genre.trim()
  const platform = input.platform.trim()
  const thumbnail = input.thumbnail?.trim() ?? ''
  const gameUrl = input.game_url?.trim() ?? ''

  if (title.length < 2) {
    throw new AppError('Informe um título com pelo menos 2 caracteres.', 400)
  }
  if (shortDescription.length < 10) {
    throw new AppError('Informe uma descrição com pelo menos 10 caracteres.', 400)
  }
  if (!genre) {
    throw new AppError('Informe o gênero.', 400)
  }
  if (!platform) {
    throw new AppError('Informe a plataforma.', 400)
  }
  if (thumbnail && !isHttpUrl(thumbnail)) {
    throw new AppError('A imagem precisa ser uma URL que comece com http:// ou https://.', 400)
  }
  if (gameUrl && !isHttpUrl(gameUrl)) {
    throw new AppError('O link do jogo precisa ser uma URL que comece com http:// ou https://.', 400)
  }

  return {
    title,
    short_description: shortDescription,
    genre,
    platform,
    // Vazio quando não há imagem: o frontend desenha uma capa com título e gênero.
    thumbnail,
    game_url: gameUrl,
  }
}

/** Recebe "3,7,12", remove repetidos e busca só esses jogos. */
export async function listGamesByIds(ids: string): Promise<Game[]> {
  const unique = [...new Set(ids.split(',').map(Number))]
  return gamesRepository.findByIds(unique)
}

export async function listPaginatedGames(query: ListGamesQuery): Promise<PaginatedGames> {
  const page = query.page
  const limit = query.limit
  const offset = (page - 1) * limit
  const filter = {
    search: query.search.trim(),
    genre: query.genre.trim(),
    sort: query.sort,
    limit,
    offset,
  }

  // As duas consultas usam o mesmo filtro e rodam em paralelo no pool do MySQL.
  const [total, data] = await Promise.all([
    gamesRepository.countFiltered(filter),
    gamesRepository.findFiltered(filter),
  ])
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit)

  return { data, total, page, limit, totalPages }
}

export async function getGame(id: number): Promise<Game> {
  const game = await gamesRepository.findById(id)
  if (!game) throw new AppError('Jogo não encontrado.', 404)
  return game
}

/** 409 antes de tentar gravar. O índice único no MySQL cobre o caso de duas gravações simultâneas. */
async function ensureTitleIsFree(title: string, ignoreId?: number): Promise<void> {
  const existing = await gamesRepository.findByTitle(title)
  if (existing && existing.id !== ignoreId) {
    throw new AppError(DUPLICATE_TITLE, 409)
  }
}

export async function createGame(input: GameInput, actor: string | null = null): Promise<Game> {
  const normalized = normalizeGameInput(input)
  await ensureTitleIsFree(normalized.title)

  let id: number
  try {
    id = await gamesRepository.insert(normalized)
  } catch (error) {
    if (isDuplicateKeyError(error)) throw new AppError(DUPLICATE_TITLE, 409)
    throw error
  }

  const game = await gamesRepository.findById(id)
  if (!game) throw new AppError('Não foi possível confirmar o jogo cadastrado.', 500)

  await recordActivity({
    action: 'game.created',
    entity: { type: 'game', id: game.id, title: game.title },
    actor,
    details: { source: 'api', genre: game.genre, platform: game.platform },
  })
  return game
}

export async function updateGame(id: number, input: GameInput, actor: string | null = null): Promise<Game> {
  const current = await gamesRepository.findById(id)
  if (!current) throw new AppError('Jogo não encontrado.', 404)

  const normalized = normalizeGameInput(input)
  await ensureTitleIsFree(normalized.title, id)

  try {
    await gamesRepository.update(id, normalized)
  } catch (error) {
    if (isDuplicateKeyError(error)) throw new AppError(DUPLICATE_TITLE, 409)
    throw error
  }

  const updated: Game = { id, ...normalized }
  await recordActivity({
    action: 'game.updated',
    entity: { type: 'game', id, title: updated.title },
    actor,
    details: diffGame(current, updated),
  })
  return updated
}

export async function deleteGame(id: number, actor: string | null = null): Promise<void> {
  const current = await gamesRepository.findById(id)
  if (!current) throw new AppError('Jogo não encontrado.', 404)
  await gamesRepository.remove(id)

  await recordActivity({
    action: 'game.deleted',
    entity: { type: 'game', id, title: current.title },
    actor,
    details: {
      source: 'api',
      snapshot: {
        title: current.title,
        short_description: current.short_description,
        genre: current.genre,
        platform: current.platform,
        game_url: current.game_url,
      },
    },
  })
}
