import { describe, expect, it, vi } from 'vitest'
import * as activitiesRepository from '../../src/repositories/activities.repository.ts'
import { diffGame, listActivities, recordActivity } from '../../src/services/activities.service.ts'
import { makeGame } from '../helpers/fixtures.ts'

vi.mock('../../src/repositories/activities.repository.ts')

const repository = vi.mocked(activitiesRepository)

describe('diffGame', () => {
  it('lista apenas os campos alterados, com valor antigo e novo', () => {
    const before = makeGame()
    const after = makeGame({ title: 'Neon Strike 2', platform: 'Web Browser' })
    expect(diffGame(before, after)).toEqual({
      source: 'api',
      changes: {
        title: { from: 'Neon Strike', to: 'Neon Strike 2' },
        platform: { from: 'PC', to: 'Web Browser' },
      },
    })
  })

  it('marca troca de imagem sem copiar a URL inteira para o histórico', () => {
    const details = diffGame(makeGame(), makeGame({ thumbnail: 'https://example.com/capa.png' }))
    expect(details.thumbnailChanged).toBe(true)
    expect(details.changes).toEqual({})
  })
})

describe('recordActivity', () => {
  it('grava o documento com data e detalhes vazios por padrão', async () => {
    repository.insert.mockResolvedValue('abc')
    await recordActivity({ action: 'auth.login', entity: { type: 'user', id: 1, title: 'admin@email.com' } })

    const document = repository.insert.mock.calls[0][0]
    expect(document).toMatchObject({ action: 'auth.login', actor: null, details: {} })
    expect(document.createdAt).toBeInstanceOf(Date)
  })

  it('não propaga falha do MongoDB', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    repository.insert.mockRejectedValue(new Error('sem conexão'))
    await expect(
      recordActivity({ action: 'auth.login', entity: { type: 'user', id: 1, title: 'x@y.com' } }),
    ).resolves.toBeUndefined()
  })
})

describe('listActivities', () => {
  it('pagina com skip e limit no banco e devolve os metadados', async () => {
    repository.countFiltered.mockResolvedValue(23)
    repository.findFiltered.mockResolvedValue([])

    const result = await listActivities({
      page: 3,
      limit: 10,
      action: 'game.updated',
      search: ' neon ',
      gameId: 4,
    })

    expect(repository.findFiltered).toHaveBeenCalledWith({
      action: 'game.updated',
      gameId: 4,
      search: 'neon',
      limit: 10,
      skip: 20,
    })
    expect(result).toMatchObject({ total: 23, page: 3, limit: 10, totalPages: 3 })
  })

  it('responde 503 quando o MongoDB está indisponível', async () => {
    const unavailable = Object.assign(new Error('connect ECONNREFUSED'), {
      name: 'MongoServerSelectionError',
    })
    repository.countFiltered.mockRejectedValue(unavailable)
    repository.findFiltered.mockRejectedValue(unavailable)

    await expect(listActivities({ page: 1, limit: 10, action: '', search: '' })).rejects.toMatchObject({
      statusCode: 503,
    })
  })
})
