import 'dotenv/config'
import { prepareDatabases } from './bootstrap.ts'
import { pool } from './connection.ts'
import { closeMongo } from './mongo.ts'

try {
  const { seeded, warnings } = await prepareDatabases()
  console.log('MySQL pronto: tabelas users e games.')
  console.log('MongoDB pronto: coleção activity_logs com validador e índices.')
  console.log(
    seeded.games > 0
      ? `Seed: ${seeded.games} jogos no MySQL e ${seeded.activities} eventos no MongoDB.`
      : 'A tabela games já tinha registros e não foi semeada de novo.',
  )
  if (seeded.users > 0) console.log(`Seed: ${seeded.users} usuários de teste no MySQL.`)
  for (const warning of warnings) console.warn(`Aviso: ${warning}`)
} catch (error) {
  console.error(
    'Falha ao preparar os bancos. Confira se o MySQL e o MongoDB estão ligados e se o .env está correto.',
  )
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
} finally {
  await pool.end()
  await closeMongo()
}
