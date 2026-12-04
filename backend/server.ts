import 'dotenv/config'
import { buildApp } from './src/app.ts'
import { prepareDatabases } from './src/database/bootstrap.ts'
import { pool } from './src/database/connection.ts'
import { closeMongo } from './src/database/mongo.ts'

const port = Number(process.env.PORT) || 3333
// localhost por padrão: a API só aceita conexões deste computador.
const host = process.env.HOST?.trim() || 'localhost'

async function start() {
  const app = await buildApp()

  app.addHook('onClose', async () => {
    await pool.end()
    await closeMongo()
  })

  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => {
      app.close().finally(() => process.exit(0))
    })
  }

  const { seeded, warnings } = await prepareDatabases()
  if (seeded.games > 0) {
    app.log.info(
      `Catálogo inicial criado: ${seeded.games} jogos no MySQL e ${seeded.activities} eventos no MongoDB.`,
    )
  }
  if (seeded.users > 0) {
    app.log.info(`${seeded.users} usuários de teste criados no MySQL.`)
  }
  for (const warning of warnings) app.log.warn(warning)

  await app.listen({ port, host })
}

start().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
