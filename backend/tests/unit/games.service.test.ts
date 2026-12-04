import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as activitiesRepository from '../../src/repositories/activities.repository.ts'
import * as gamesRepository from '../../src/repositories/games.repository.ts'
import {
  createGame,
  deleteGame,
  listGamesByIds,
  listPaginatedGames,
  normalizeGameInput,
  updateGame,
} from '../../src/services/games.service.ts'
import { makeGame, validGameBody } from '../helpers/fixtures.ts'

vi.mock('../../src/repositories/games.repository.ts')
vi.mock('../../src/repositories/activities.repository.ts')

const games = vi.mocked(gamesRepository)
const activities = vi.mocked(activitiesRepository)

beforeEach(() => {
  activities.insert.mockResolvedValue('id-do-evento')
})

describe('normalizeGameInput', () => {
  it('apara os textos e mantém thumbnail vazio quando não há imagem', () => {
    const result = normalizeGameInput({
      ...validGameBody,
      title: '  Galáxia Perdida  ',
      thumbnail: '   ',
    })
    expect(result.title).toBe('Galáxia Perdida')
    expect(result.thumbnail).toBe('')
    expect(result.game_url).toBe('')
  })

  it('recusa título que só tem espaços, mesmo passando no tamanho do schema', () => {
    expect(() => normalizeGameInput({ ...validGameBody, title: '   ' })).toThrow(
      expect.objectContaining({ statusCode: 400 }),
    )
  })

  it('recusa URL que não seja http ou https', () => {
    expect(() => normalizeGameInput({ ...validGameBody, thumbnail: 'javascript:alert(1)' })).toThrow(
      expect.objectContaining({ statusCode: 400 }),
    )
  })
})

describe('listPaginatedGames', () => {
  it('calcula o offset pela página e devolve os metadados', async () => {
    games.countFiltered.mockResolvedValue(12)
    games.findFiltered.mockResolvedValue([makeGame()])

    const result = await listPaginatedGames({
      page: 2,
      limit: 5,
      search: '  neon ',
      genre: '',
      sort: 'title-asc',
    })

    expect(games.findFiltered).toHaveBeenCalledWith(
      expect.objectContaining({ offset: 5, limit: 5, search: 'neon', sort: 'title-asc' }),
    )
    expect(result).toMatchObject({ total: 12, page: 2, limit: 5, totalPages: 3 })
  })

  it('devolve totalPages 0 quando nada é encontrado', async () => {
    games.countFiltered.mockResolvedValue(0)
    games.findFiltered.mockResolvedValue([])
    const result = await listPaginatedGames({ page: 1, limit: 10, search: 'x', genre: '', sort: 'id' })
    expect(result.totalPages).toBe(0)
  })
})

describe('listGamesByIds', () => {
  it('remove ids repetidos antes de consultar', async () => {
    games.findByIds.mockResolvedValue([])
    await listGamesByIds('3,7,3,12')
    expect(games.findByIds).toHaveBeenCalledWith([3, 7, 12])
  })
})

describe('createGame', () => {
  it('grava no MySQL e registra game.created no MongoDB com o autor', async () => {
    const created = makeGame({ id: 13, title: 'Galáxia Perdida', genre: 'MMORPG' })
    games.findByTitle.mockResolvedValue(null)
    games.insert.mockResolvedValue(13)
    games.findById.mockResolvedValue(created)

    const result = await createGame(validGameBody, 'admin@email.com')

    expect(result).toEqual(created)
    expect(activities.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'game.created',
        entity: { type: 'game', id: 13, title: 'Galáxia Perdida' },
        actor: 'admin@email.com',
      }),
    )
  })

  it('responde 409 quando o título já existe e não grava nada', async () => {
    games.findByTitle.mockResolvedValue(makeGame({ id: 2 }))
    await expect(createGame(validGameBody)).rejects.toMatchObject({ statusCode: 409 })
    expect(games.insert).not.toHaveBeenCalled()
    expect(activities.insert).not.toHaveBeenCalled()
  })

  it('responde 409 quando o índice único do MySQL recusa (gravação simultânea)', async () => {
    games.findByTitle.mockResolvedValue(null)
    games.insert.mockRejectedValue(Object.assign(new Error('Duplicate entry'), { code: 'ER_DUP_ENTRY' }))
    await expect(createGame(validGameBody)).rejects.toMatchObject({ statusCode: 409 })
  })

  it('mantém o jogo salvo mesmo se o MongoDB falhar ao registrar o histórico', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    games.findByTitle.mockResolvedValue(null)
    games.insert.mockResolvedValue(13)
    games.findById.mockResolvedValue(makeGame({ id: 13 }))
    activities.insert.mockRejectedValue(new Error('MongoDB fora do ar'))

    await expect(createGame(validGameBody)).resolves.toMatchObject({ id: 13 })
    expect(consoleError).toHaveBeenCalled()
  })
})

describe('updateGame', () => {
  it('responde 404 quando o jogo não existe', async () => {
    games.findById.mockResolvedValue(null)
    await expect(updateGame(99, validGameBody)).rejects.toMatchObject({ statusCode: 404 })
  })

  it('permite manter o próprio título', async () => {
    const current = makeGame({ id: 5, title: 'Galáxia Perdida' })
    games.findById.mockResolvedValue(current)
    games.findByTitle.mockResolvedValue(current)
    await expect(updateGame(5, validGameBody)).resolves.toMatchObject({ id: 5 })
  })

  it('responde 409 quando o novo título pertence a outro jogo', async () => {
    games.findById.mockResolvedValue(makeGame({ id: 5 }))
    games.findByTitle.mockResolvedValue(makeGame({ id: 6, title: 'Galáxia Perdida' }))
    await expect(updateGame(5, validGameBody)).rejects.toMatchObject({ statusCode: 409 })
    expect(games.update).not.toHaveBeenCalled()
  })

  it('registra no histórico só os campos que mudaram', async () => {
    const current = makeGame({
      id: 5,
      title: 'Galáxia Perdida',
      genre: 'MMORPG',
      platform: 'PC',
      game_url: '',
    })
    games.findById.mockResolvedValue(current)
    games.findByTitle.mockResolvedValue(current)

    await updateGame(5, {
      ...validGameBody,
      platform: 'Web Browser',
      short_description: current.short_description,
    })

    const document = activities.insert.mock.calls[0][0]
    expect(document.action).toBe('game.updated')
    expect(document.details.changes).toEqual({ platform: { from: 'PC', to: 'Web Browser' } })
  })
})

describe('deleteGame', () => {
  it('responde 404 quando o jogo não existe', async () => {
    games.findById.mockResolvedValue(null)
    await expect(deleteGame(99)).rejects.toMatchObject({ statusCode: 404 })
    expect(games.remove).not.toHaveBeenCalled()
  })

  it('guarda uma cópia do jogo no histórico antes de ele sumir do MySQL', async () => {
    games.findById.mockResolvedValue(makeGame({ id: 4 }))
    await deleteGame(4, 'admin@email.com')

    expect(games.remove).toHaveBeenCalledWith(4)
    const document = activities.insert.mock.calls[0][0]
    expect(document.action).toBe('game.deleted')
    expect(document.details.snapshot).toMatchObject({ title: 'Neon Strike', genre: 'Shooter' })
  })
})
