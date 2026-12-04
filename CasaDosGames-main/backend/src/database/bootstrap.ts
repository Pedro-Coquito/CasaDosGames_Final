import { prepareMongo } from './mongo-setup.ts'
import { prepareMysql } from './mysql-setup.ts'
import { seedIfEmpty, type SeedResult } from './seed.ts'

export interface BootstrapResult {
  seeded: SeedResult
  warnings: string[]
}

/**
 * Prepara os dois bancos na ordem certa:
 * 1. MySQL: database, tabelas users/games e índices.
 * 2. MongoDB: coleção activity_logs, validador e índices.
 * 3. Seed: jogos e usuários no MySQL (só com tabela vazia) e os eventos de criação no MongoDB.
 */
export async function prepareDatabases(): Promise<BootstrapResult> {
  const mysql = await prepareMysql()
  const mongo = await prepareMongo()
  const seeded = await seedIfEmpty()
  return { seeded, warnings: [...mysql.warnings, ...mongo.warnings] }
}
