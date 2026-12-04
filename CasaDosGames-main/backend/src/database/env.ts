export interface DatabaseConfig {
  host: string
  port: number
  user: string
  password: string
  database: string
}

export interface MongoConfig {
  url: string
  database: string
}

const SAFE_NAME = /^[A-Za-z0-9_]+$/

export function readDatabaseConfig(): DatabaseConfig {
  const database = process.env.DB_NAME?.trim() || 'casa_dos_games'
  if (!SAFE_NAME.test(database)) {
    throw new Error('DB_NAME só pode conter letras, números e _.')
  }

  const port = Number(process.env.DB_PORT) || 3306

  return {
    host: process.env.DB_HOST?.trim() || 'localhost',
    port,
    user: process.env.DB_USER?.trim() || 'root',
    password: process.env.DB_PASSWORD ?? '',
    database,
  }
}

export function readMongoConfig(): MongoConfig {
  const database = process.env.MONGO_DB?.trim() || 'casa_dos_games'
  if (!SAFE_NAME.test(database)) {
    throw new Error('MONGO_DB só pode conter letras, números e _.')
  }

  return {
    url: process.env.MONGO_URL?.trim() || 'mongodb://localhost:27017',
    database,
  }
}
