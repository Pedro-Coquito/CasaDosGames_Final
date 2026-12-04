import { pool } from '../database/connection.ts'
import { mongoDb } from '../database/mongo.ts'

export interface HealthStatus {
  status: 'ok' | 'degraded'
  mysql: 'ok' | 'indisponível'
  mongodb: 'ok' | 'indisponível'
}

async function pingMysql(): Promise<boolean> {
  try {
    await pool.query('SELECT 1')
    return true
  } catch {
    return false
  }
}

async function pingMongo(): Promise<boolean> {
  try {
    await mongoDb().command({ ping: 1 })
    return true
  } catch {
    return false
  }
}

export async function checkHealth(): Promise<HealthStatus> {
  const [mysqlOk, mongoOk] = await Promise.all([pingMysql(), pingMongo()])
  return {
    status: mysqlOk && mongoOk ? 'ok' : 'degraded',
    mysql: mysqlOk ? 'ok' : 'indisponível',
    mongodb: mongoOk ? 'ok' : 'indisponível',
  }
}
