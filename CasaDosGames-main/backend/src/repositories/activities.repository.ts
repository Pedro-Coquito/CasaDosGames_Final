import type { Collection, Filter } from 'mongodb'
import { COLLECTIONS, mongoDb } from '../database/mongo.ts'
import type { Activity, ActivityDocument, ActivityFilter } from '../types/activity.ts'

function collection(): Collection<ActivityDocument> {
  return mongoDb().collection<ActivityDocument>(COLLECTIONS.activities)
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Monta o filtro como objeto. O texto digitado vira valor de campo ou regex escapada,
 * nunca operador: { action: '$where' } continua sendo só uma string comparada por igualdade.
 */
export function toMongoFilter(filter: ActivityFilter): Filter<ActivityDocument> {
  const query: Filter<ActivityDocument> = {}
  if (filter.action) query.action = filter.action
  if (filter.gameId !== undefined) {
    query['entity.type'] = 'game'
    query['entity.id'] = filter.gameId
  }
  if (filter.search) {
    query['entity.title'] = { $regex: escapeRegex(filter.search), $options: 'i' }
  }
  return query
}

function mapActivity(document: ActivityDocument): Activity {
  return {
    id: document._id ? document._id.toHexString() : '',
    action: document.action,
    entity: document.entity,
    actor: document.actor,
    details: document.details,
    createdAt: document.createdAt.toISOString(),
  }
}

export async function insert(document: ActivityDocument): Promise<string> {
  const result = await collection().insertOne(document)
  return result.insertedId.toHexString()
}

export async function insertMany(documents: ActivityDocument[]): Promise<number> {
  if (documents.length === 0) return 0
  const result = await collection().insertMany(documents)
  return result.insertedCount
}

export async function countFiltered(filter: ActivityFilter): Promise<number> {
  return collection().countDocuments(toMongoFilter(filter))
}

export async function findFiltered(
  filter: ActivityFilter & { limit: number; skip: number },
): Promise<Activity[]> {
  const documents = await collection()
    .find(toMongoFilter(filter))
    .sort({ createdAt: -1, _id: -1 })
    .skip(filter.skip)
    .limit(filter.limit)
    .toArray()
  return documents.map(mapActivity)
}
