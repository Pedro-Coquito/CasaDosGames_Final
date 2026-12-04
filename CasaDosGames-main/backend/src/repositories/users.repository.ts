import type { ResultSetHeader, RowDataPacket } from 'mysql2'
import { pool } from '../database/connection.ts'
import type { UserRecord } from '../types/user.ts'

interface UserRow extends RowDataPacket {
  id: number
  name: string
  email: string
  password_hash: string
}

interface CountRow extends RowDataPacket {
  total: number
}

export interface NewUser {
  name: string
  email: string
  passwordHash: string
}

function mapUser(row: UserRow): UserRecord {
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
  }
}

export async function findByEmail(email: string): Promise<UserRecord | null> {
  const [rows] = await pool.query<UserRow[]>(
    'SELECT id, name, email, password_hash FROM users WHERE email = ? LIMIT 1',
    [email],
  )
  const row = rows[0]
  return row ? mapUser(row) : null
}

export async function insertManyIfEmpty(users: NewUser[]): Promise<number> {
  const connection = await pool.getConnection()

  try {
    await connection.beginTransaction()
    const [rows] = await connection.query<CountRow[]>('SELECT COUNT(*) AS total FROM users')
    if (Number(rows[0]?.total ?? 0) > 0) {
      await connection.commit()
      return 0
    }

    for (const user of users) {
      await connection.query<ResultSetHeader>(
        'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
        [user.name, user.email, user.passwordHash],
      )
    }

    await connection.commit()
    return users.length
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}
