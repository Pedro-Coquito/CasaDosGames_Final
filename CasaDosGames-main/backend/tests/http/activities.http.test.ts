import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import * as activitiesRepository from '../../src/repositories/activities.repository.ts'
import { authHeader, createTestApp } from '../helpers/app.ts'

vi.mock('../../src/repositories/activities.repository.ts')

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

describe('GET /activities', () => {
  it('401 sem token', async () => {
    const response = await app.inject({ method: 'GET', url: '/activities' })
    expect(response.statusCode).toBe(401)
  })

  it('200 com página e filtros aplicados no repositório', async () => {
    activities.countFiltered.mockResolvedValue(3)
    activities.findFiltered.mockResolvedValue([
      {
        id: '6b10710510f3cd449d008a57',
        action: 'game.deleted',
        entity: { type: 'game', id: 13, title: 'Galáxia Perdida' },
        actor: 'admin@email.com',
        details: { source: 'api' },
        createdAt: '2026-12-02T19:30:27.000Z',
      },
    ])

    const response = await app.inject({
      method: 'GET',
      url: '/activities?page=1&limit=5&action=game.deleted&gameId=13',
      headers: auth,
    })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toMatchObject({ total: 3, page: 1, limit: 5, totalPages: 1 })
    expect(activities.findFiltered).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'game.deleted', gameId: 13, skip: 0, limit: 5 }),
    )
  })

  it.each([
    ['action=qualquer', 'Tipo de atividade inválido.'],
    ['gameId=0', 'O id do jogo precisa ser um número inteiro a partir de 1.'],
    ['limit=51', 'O limite precisa ser um número inteiro entre 1 e 50.'],
  ])('400 para %s', async (query, message) => {
    const response = await app.inject({ method: 'GET', url: `/activities?${query}`, headers: auth })
    expect(response.statusCode).toBe(400)
    expect(response.json()).toEqual({ message })
  })

  it('503 quando o MongoDB está fora', async () => {
    const unavailable = Object.assign(new Error('connect ECONNREFUSED'), {
      name: 'MongoServerSelectionError',
    })
    activities.countFiltered.mockRejectedValue(unavailable)
    activities.findFiltered.mockRejectedValue(unavailable)

    const response = await app.inject({ method: 'GET', url: '/activities', headers: auth })
    expect(response.statusCode).toBe(503)
    expect(response.json().message).toMatch(/histórico está indisponível/)
  })
})
