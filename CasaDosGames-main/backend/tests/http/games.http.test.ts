import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import * as activitiesRepository from '../../src/repositories/activities.repository.ts'
import * as gamesRepository from '../../src/repositories/games.repository.ts'
import { authHeader, createTestApp } from '../helpers/app.ts'
import { makeGame, validGameBody } from '../helpers/fixtures.ts'

vi.mock('../../src/repositories/games.repository.ts')
vi.mock('../../src/repositories/activities.repository.ts')

const games = vi.mocked(gamesRepository)
const activities = vi.mocked(activitiesRepository)

let app: Awaited<ReturnType<typeof createTestApp>>
let auth: Record<string, string>

beforeAll(async () => {
  app = await createTestApp()
  auth = authHeader(app)
})

afterAll(async () => {
  await app.close()
})

describe('autenticação nas rotas de jogos', () => {
  it('sem token responde 401', async () => {
    const response = await app.inject({ method: 'GET', url: '/games/paginated' })
    expect(response.statusCode).toBe(401)
    expect(response.json()).toEqual({ message: 'Sessão inválida ou expirada. Faça login novamente.' })
  })

  it('token assinado com outro segredo responde 401', async () => {
    const forged =
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIiwiZW1haWwiOiJ4QHkuY29tIiwibmFtZSI6IngifQ.' +
      'assinatura-falsa'
    const response = await app.inject({
      method: 'GET',
      url: '/games/paginated',
      headers: { authorization: `Bearer ${forged}` },
    })
    expect(response.statusCode).toBe(401)
  })
})

describe('GET /games/paginated', () => {
  it('200 com dados e metadados de paginação', async () => {
    games.countFiltered.mockResolvedValue(12)
    games.findFiltered.mockResolvedValue([makeGame()])

    const response = await app.inject({
      method: 'GET',
      url: '/games/paginated?page=2&limit=5&search=neon&sort=title-asc',
      headers: auth,
    })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toMatchObject({ total: 12, page: 2, limit: 5, totalPages: 3 })
    expect(games.findFiltered).toHaveBeenCalledWith(expect.objectContaining({ offset: 5, search: 'neon' }))
  })

  it.each([
    ['page=0', 'A página precisa ser um número inteiro a partir de 1.'],
    ['limit=80', 'O limite precisa ser um número inteiro entre 1 e 50.'],
    ['sort=preco', 'Ordenação inválida.'],
    ['search=' + 'a'.repeat(101), 'A busca pode ter no máximo 100 caracteres.'],
    ['campo=x', 'Há campos que esta rota não aceita.'],
  ])('400 para querystring inválida (%s)', async (query, message) => {
    const response = await app.inject({ method: 'GET', url: `/games/paginated?${query}`, headers: auth })
    expect(response.statusCode).toBe(400)
    expect(response.json()).toEqual({ message })
  })
})

describe('GET /games/by-ids', () => {
  it('200 com os jogos pedidos', async () => {
    games.findByIds.mockResolvedValue([makeGame({ id: 3 })])
    const response = await app.inject({ method: 'GET', url: '/games/by-ids?ids=3,7', headers: auth })
    expect(response.statusCode).toBe(200)
    expect(games.findByIds).toHaveBeenCalledWith([3, 7])
  })

  it.each(['ids=', 'ids=1,a', 'ids=0', 'ids=1;DROP TABLE games'])('400 para %s', async (query) => {
    const response = await app.inject({ method: 'GET', url: `/games/by-ids?${query}`, headers: auth })
    expect(response.statusCode).toBe(400)
  })
})

describe('GET /games/:id', () => {
  it('200 quando existe', async () => {
    games.findById.mockResolvedValue(makeGame({ id: 4 }))
    const response = await app.inject({ method: 'GET', url: '/games/4', headers: auth })
    expect(response.statusCode).toBe(200)
    expect(response.json()).toMatchObject({ id: 4 })
  })

  it('404 quando não existe', async () => {
    games.findById.mockResolvedValue(null)
    const response = await app.inject({ method: 'GET', url: '/games/999', headers: auth })
    expect(response.statusCode).toBe(404)
    expect(response.json()).toEqual({ message: 'Jogo não encontrado.' })
  })

  it('400 quando o id não é número', async () => {
    const response = await app.inject({ method: 'GET', url: '/games/abc', headers: auth })
    expect(response.statusCode).toBe(400)
    expect(response.json()).toEqual({ message: 'Identificador inválido.' })
  })
})

describe('POST /games', () => {
  it('201 e grava o autor vindo do token no histórico', async () => {
    games.findByTitle.mockResolvedValue(null)
    games.insert.mockResolvedValue(13)
    games.findById.mockResolvedValue(makeGame({ id: 13, title: validGameBody.title }))
    activities.insert.mockResolvedValue('evento')

    const response = await app.inject({
      method: 'POST',
      url: '/games',
      headers: auth,
      payload: validGameBody,
    })

    expect(response.statusCode).toBe(201)
    expect(response.json()).toMatchObject({ id: 13 })
    expect(activities.insert.mock.calls[0][0]).toMatchObject({
      action: 'game.created',
      actor: 'admin@email.com',
    })
  })

  it('409 quando o título já existe', async () => {
    games.findByTitle.mockResolvedValue(makeGame({ id: 2 }))
    const response = await app.inject({
      method: 'POST',
      url: '/games',
      headers: auth,
      payload: validGameBody,
    })
    expect(response.statusCode).toBe(409)
    expect(response.json()).toEqual({ message: 'Já existe um jogo com esse título.' })
  })

  it.each([
    [{ ...validGameBody, title: 'A' }, 'Informe um título com pelo menos 2 caracteres.'],
    [{ ...validGameBody, short_description: 'curta' }, 'Informe uma descrição com pelo menos 10 caracteres.'],
    [
      { ...validGameBody, thumbnail: 'ftp://x' },
      'A imagem precisa ser uma URL que comece com http:// ou https://.',
    ],
    [{ ...validGameBody, admin: true }, 'Há campos que esta rota não aceita.'],
    [{ title: 'Só título' }, 'Informe uma descrição com pelo menos 10 caracteres.'],
  ])('400 para corpo inválido %#', async (payload, message) => {
    const response = await app.inject({ method: 'POST', url: '/games', headers: auth, payload })
    expect(response.statusCode).toBe(400)
    expect(response.json()).toEqual({ message })
  })

  it('400 para JSON malformado', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/games',
      headers: { ...auth, 'content-type': 'application/json' },
      payload: '{quebrado',
    })
    expect(response.statusCode).toBe(400)
    expect(response.json()).toEqual({ message: 'O corpo da requisição não é um JSON válido.' })
  })
})

describe('PUT /games/:id', () => {
  it('200 com o jogo atualizado', async () => {
    const current = makeGame({ id: 5, title: validGameBody.title })
    games.findById.mockResolvedValue(current)
    games.findByTitle.mockResolvedValue(current)
    activities.insert.mockResolvedValue('evento')

    const response = await app.inject({
      method: 'PUT',
      url: '/games/5',
      headers: auth,
      payload: validGameBody,
    })
    expect(response.statusCode).toBe(200)
    expect(response.json()).toMatchObject({ id: 5, genre: 'MMORPG' })
    expect(games.update).toHaveBeenCalledWith(5, expect.objectContaining({ title: validGameBody.title }))
  })

  it('404 quando o jogo não existe', async () => {
    games.findById.mockResolvedValue(null)
    const response = await app.inject({
      method: 'PUT',
      url: '/games/99',
      headers: auth,
      payload: validGameBody,
    })
    expect(response.statusCode).toBe(404)
  })
})

describe('DELETE /games/:id', () => {
  it('204 sem corpo', async () => {
    games.findById.mockResolvedValue(makeGame({ id: 4 }))
    activities.insert.mockResolvedValue('evento')
    const response = await app.inject({ method: 'DELETE', url: '/games/4', headers: auth })
    expect(response.statusCode).toBe(204)
    expect(response.body).toBe('')
  })

  it('404 quando o jogo não existe', async () => {
    games.findById.mockResolvedValue(null)
    const response = await app.inject({ method: 'DELETE', url: '/games/4', headers: auth })
    expect(response.statusCode).toBe(404)
  })
})

describe('erro inesperado', () => {
  it('500 com mensagem genérica, sem SQL nem stack na resposta', async () => {
    games.findById.mockRejectedValue(
      new Error("ER_BAD_FIELD_ERROR: Unknown column 'senha' in SELECT * FROM users"),
    )
    const response = await app.inject({ method: 'GET', url: '/games/1', headers: auth })

    expect(response.statusCode).toBe(500)
    expect(response.json()).toEqual({ message: 'Erro interno ao processar a requisição.' })
    expect(response.body).not.toMatch(/SELECT|ER_BAD|senha|stack/i)
  })
})
