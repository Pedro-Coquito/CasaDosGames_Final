import { MongoClient, type Db } from 'mongodb'
import { readMongoConfig } from './env.ts'

const config = readMongoConfig()

export const COLLECTIONS = {
  activities: 'activity_logs',
} as const

// Uma instância de MongoClient já mantém um pool de conexões.
// O backend inteiro reaproveita este cliente.
export const mongoClient = new MongoClient(config.url, {
  serverSelectionTimeoutMS: 5000,
  maxPoolSize: 10,
  appName: 'casa-dos-games',
})

export function mongoDb(): Db {
  return mongoClient.db(config.database)
}

export async function connectMongo(): Promise<Db> {
  await mongoClient.connect()
  const db = mongoDb()
  await db.command({ ping: 1 })
  return db
}

export async function closeMongo(): Promise<void> {
  await mongoClient.close()
}
