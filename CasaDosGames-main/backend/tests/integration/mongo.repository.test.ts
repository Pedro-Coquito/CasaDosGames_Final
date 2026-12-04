import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { COLLECTIONS, closeMongo, mongoDb } from '../../src/database/mongo.ts'
import { prepareMongo } from '../../src/database/mongo-setup.ts'
import * as activities from '../../src/repositories/activities.repository.ts'
import type { ActivityDocument } from '../../src/types/activity.ts'

function event(overrides: Partial<ActivityDocument> = {}): ActivityDocument {
  return {
    action: 'game.created',
    entity: { type: 'game', id: 1, title: 'Neon Strike' },
    actor: 'admin@email.com',
    details: { source: 'api' },
    createdAt: new Date('2026-12-01T10:00:00Z'),
    ...overrides,
  }
}

beforeAll(async () => {
  await prepareMongo()
})

beforeEach(async () => {
  await mongoDb().collection(COLLECTIONS.activities).deleteMany({})
})

afterAll(async () => {
  await closeMongo()
})

describe('activities.repository (MongoDB real)', () => {
  it('grava e lê do mais recente para o mais antigo, paginando no banco', async () => {
    await activities.insertMany([
      event({
        createdAt: new Date('2026-12-01T10:00:00Z'),
        entity: { type: 'game', id: 1, title: 'Primeiro' },
      }),
      event({
        createdAt: new Date('2026-12-01T11:00:00Z'),
        entity: { type: 'game', id: 2, title: 'Segundo' },
      }),
      event({
        createdAt: new Date('2026-12-01T12:00:00Z'),
        entity: { type: 'game', id: 3, title: 'Terceiro' },
      }),
    ])

    const page = await activities.findFiltered({ action: '', search: '', limit: 2, skip: 1 })
    expect(page.map((a) => a.entity.title)).toEqual(['Segundo', 'Primeiro'])
    expect(page[0].id).toMatch(/^[0-9a-f]{24}$/)
    expect(page[0].createdAt).toBe('2026-12-01T11:00:00.000Z')
    expect(await activities.countFiltered({ action: '', search: '' })).toBe(3)
  })

  it('filtra por jogo e por ação', async () => {
    await activities.insertMany([
      event({ action: 'game.created', entity: { type: 'game', id: 7, title: 'Alvo' } }),
      event({ action: 'game.updated', entity: { type: 'game', id: 7, title: 'Alvo' } }),
      event({ action: 'game.updated', entity: { type: 'game', id: 8, title: 'Outro' } }),
    ])
    expect(await activities.countFiltered({ action: '', gameId: 7, search: '' })).toBe(2)
    expect(await activities.countFiltered({ action: 'game.updated', gameId: 7, search: '' })).toBe(1)
  })

  it('busca por título sem diferenciar maiúsculas e sem interpretar regex', async () => {
    await activities.insertMany([
      event({ entity: { type: 'game', id: 1, title: 'Neon Strike' } }),
      event({ entity: { type: 'game', id: 2, title: 'N.on' } }),
    ])
    expect(await activities.countFiltered({ action: '', search: 'NEON', gameId: undefined })).toBe(1)
    expect(await activities.countFiltered({ action: '', search: 'n.on', gameId: undefined })).toBe(1)
  })

  it('o validador da coleção recusa documento com ação desconhecida', async () => {
    await expect(
      activities.insert(event({ action: 'game.hackeado' as ActivityDocument['action'] })),
    ).rejects.toMatchObject({ code: 121 })
  })

  it('cria os índices usados pelas consultas', async () => {
    const indexes = await mongoDb().collection(COLLECTIONS.activities).indexes()
    expect(indexes.map((index) => index.name)).toEqual(
      expect.arrayContaining(['idx_createdAt', 'idx_entity_createdAt', 'idx_action_createdAt']),
    )
  })
})
