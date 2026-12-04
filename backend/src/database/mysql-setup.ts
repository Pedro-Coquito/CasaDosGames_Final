import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import mysql, { type Connection, type ResultSetHeader, type RowDataPacket } from 'mysql2/promise'
import { readDatabaseConfig } from './env.ts'

function databaseCode(error: unknown): string {
  if (!error || typeof error !== 'object' || !('code' in error)) return ''
  return String(error.code)
}

export function mysqlStartupError(error: unknown): Error {
  const code = databaseCode(error)
  if (code === 'ECONNREFUSED') {
    return new Error(
      'Não foi possível conectar ao MySQL. Ligue o serviço do MySQL (no Windows, em services.msc) e confira DB_HOST, DB_PORT, DB_USER e DB_PASSWORD no arquivo .env.',
    )
  }
  if (code === 'ER_ACCESS_DENIED_ERROR') {
    return new Error('O MySQL recusou o usuário ou a senha. Ajuste DB_USER e DB_PASSWORD no arquivo .env.')
  }
  if (error instanceof Error) return error
  return new Error('Falha ao preparar o MySQL.')
}

async function readCreateTableStatements(): Promise<string[]> {
  const schemaPath = path.join(path.dirname(fileURLToPath(import.meta.url)), 'schema.sql')
  const raw = await readFile(schemaPath, 'utf8')
  const withoutComments = raw
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')

  const statements = withoutComments
    .split(';')
    .map((statement) => statement.trim())
    .filter((statement) => statement.toUpperCase().startsWith('CREATE TABLE'))

  if (statements.length === 0) {
    throw new Error('schema.sql não contém CREATE TABLE.')
  }
  return statements
}

async function indexExists(
  connection: Connection,
  database: string,
  table: string,
  index: string,
): Promise<boolean> {
  const [rows] = await connection.query<RowDataPacket[]>(
    `SELECT 1
     FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ?
     LIMIT 1`,
    [database, table, index],
  )
  return rows.length > 0
}

/**
 * Bancos criados na versão anterior do projeto já têm a tabela games sem os índices novos.
 * CREATE TABLE IF NOT EXISTS não altera tabela existente, então os índices entram aqui.
 */
async function migrateExistingGamesTable(connection: Connection, database: string): Promise<string[]> {
  const warnings: string[] = []

  if (!(await indexExists(connection, database, 'games', 'uq_games_title'))) {
    const [duplicates] = await connection.query<RowDataPacket[]>(
      'SELECT title FROM games GROUP BY title HAVING COUNT(*) > 1 LIMIT 5',
    )
    if (duplicates.length > 0) {
      const titles = duplicates.map((row) => String(row.title)).join(', ')
      warnings.push(
        `A tabela games tem títulos repetidos (${titles}). Renomeie ou exclua as cópias e rode npm run db:setup de novo para criar o índice único.`,
      )
    } else {
      await connection.query('ALTER TABLE games ADD UNIQUE KEY uq_games_title (title)')
    }
  }

  if (!(await indexExists(connection, database, 'games', 'idx_games_genre'))) {
    await connection.query('ALTER TABLE games ADD KEY idx_games_genre (genre)')
  }

  warnings.push(...(await migrateGeneratedCovers(connection, database)))
  return warnings
}

/**
 * A versão anterior gravava uma capa SVG inteira (data URL, cerca de 600 bytes na resposta) em cada jogo sem imagem,
 * e esse texto viajava em toda listagem. Agora a coluna guarda só URL e o frontend desenha a capa.
 */
async function migrateGeneratedCovers(connection: Connection, database: string): Promise<string[]> {
  await connection.query<ResultSetHeader>(
    "UPDATE games SET thumbnail = '' WHERE thumbnail LIKE 'data:image/svg+xml%'",
  )

  const [columns] = await connection.query<RowDataPacket[]>(
    `SELECT DATA_TYPE AS type
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'games' AND COLUMN_NAME = 'thumbnail'`,
    [database],
  )
  if (String(columns[0]?.type ?? '').toLowerCase() !== 'text') return []

  const [tooLong] = await connection.query<RowDataPacket[]>(
    'SELECT COUNT(*) AS total FROM games WHERE CHAR_LENGTH(thumbnail) > 2048',
  )
  if (Number(tooLong[0]?.total ?? 0) > 0) {
    return [
      'Há imagens com mais de 2048 caracteres na tabela games; a coluna thumbnail não foi convertida para VARCHAR.',
    ]
  }

  await connection.query("ALTER TABLE games MODIFY thumbnail VARCHAR(2048) NOT NULL DEFAULT ''")
  return []
}

export async function prepareMysql(): Promise<{ warnings: string[] }> {
  const config = readDatabaseConfig()
  let admin: Connection | undefined

  try {
    admin = await mysql.createConnection({
      host: config.host,
      port: config.port,
      user: config.user,
      password: config.password,
      multipleStatements: false,
    })

    // O nome do banco não aceita placeholder; ele já foi validado em env.ts (só letras, números e _).
    await admin.query(
      `CREATE DATABASE IF NOT EXISTS \`${config.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    )
    await admin.query(`USE \`${config.database}\``)

    for (const statement of await readCreateTableStatements()) {
      await admin.query(statement)
    }

    const warnings = await migrateExistingGamesTable(admin, config.database)
    return { warnings }
  } catch (error) {
    throw mysqlStartupError(error)
  } finally {
    await admin?.end()
  }
}
