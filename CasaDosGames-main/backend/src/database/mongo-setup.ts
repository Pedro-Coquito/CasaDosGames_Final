import type { Db, Document } from 'mongodb'
import { ACTIVITY_ACTIONS } from '../types/activity.ts'
import { COLLECTIONS, connectMongo } from './mongo.ts'

/**
 * Regras mínimas que o MongoDB confere em cada documento do histórico.
 * Os campos comuns são obrigatórios; details fica livre porque muda conforme a ação.
 */
const activityValidator: Document = {
  $jsonSchema: {
    bsonType: 'object',
    required: ['action', 'entity', 'details', 'createdAt'],
    properties: {
      action: { enum: [...ACTIVITY_ACTIONS] },
      entity: {
        bsonType: 'object',
        required: ['type', 'title'],
        properties: {
          type: { enum: ['game', 'user'] },
          id: { bsonType: ['int', 'long', 'double', 'null'] },
          title: { bsonType: 'string', maxLength: 120 },
        },
      },
      actor: { bsonType: ['string', 'null'] },
      details: { bsonType: 'object' },
      createdAt: { bsonType: 'date' },
    },
  },
}

function mongoStartupError(error: unknown): Error {
  const name = error instanceof Error ? error.name : ''
  if (name === 'MongoServerSelectionError' || name === 'MongoNetworkError') {
    return new Error(
      'Não foi possível conectar ao MongoDB. Ligue o serviço (no Windows, MongoDB) ou o container e confira MONGO_URL no arquivo .env.',
    )
  }
  if (error instanceof Error) return error
  return new Error('Falha ao preparar o MongoDB.')
}

async function ensureActivityCollection(db: Db): Promise<string[]> {
  const warnings: string[] = []
  const name = COLLECTIONS.activities
  const existing = await db.listCollections({ name }, { nameOnly: true }).toArray()

  if (existing.length === 0) {
    await db.createCollection(name, {
      validator: activityValidator,
      validationLevel: 'moderate',
      validationAction: 'error',
    })
  } else {
    try {
      await db.command({
        collMod: name,
        validator: activityValidator,
        validationLevel: 'moderate',
        validationAction: 'error',
      })
    } catch {
      warnings.push(
        `Não foi possível atualizar o validador da coleção ${name}. Confira as permissões do usuário do MongoDB.`,
      )
    }
  }

  const collection = db.collection(name)
  // Histórico geral: mais recente primeiro.
  await collection.createIndex({ createdAt: -1 }, { name: 'idx_createdAt' })
  // Histórico de um jogo (tela de detalhe).
  await collection.createIndex(
    { 'entity.type': 1, 'entity.id': 1, createdAt: -1 },
    { name: 'idx_entity_createdAt' },
  )
  // Filtro por tipo de ação na tela de histórico.
  await collection.createIndex({ action: 1, createdAt: -1 }, { name: 'idx_action_createdAt' })

  return warnings
}

export async function prepareMongo(): Promise<{ warnings: string[] }> {
  try {
    const db = await connectMongo()
    const warnings = await ensureActivityCollection(db)
    return { warnings }
  } catch (error) {
    throw mongoStartupError(error)
  }
}
