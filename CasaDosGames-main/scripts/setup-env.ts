/**
 * Cria o .env a partir do .env.example (se ainda não existir) e gera um JWT_SECRET aleatório
 * quando o valor ainda é o de exemplo. Rodar de novo não apaga nada que já foi configurado.
 * Uso: npm run setup:env
 */
import { randomBytes } from 'node:crypto'
import { copyFile, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'

const PLACEHOLDER = 'troque-por-um-valor-longo-e-aleatorio'

if (!existsSync('.env')) {
  await copyFile('.env.example', '.env')
  console.log('.env criado a partir do .env.example.')
} else {
  console.log('.env já existe; só o JWT_SECRET será conferido.')
}

const content = await readFile('.env', 'utf8')
const match = content.match(/^JWT_SECRET=(.*)$/m)
const current = match?.[1]?.trim() ?? ''

if (current && current !== PLACEHOLDER && current.length >= 32) {
  console.log('JWT_SECRET já configurado.')
} else {
  const secret = randomBytes(48).toString('hex')
  const line = `JWT_SECRET=${secret}`
  const next = match ? content.replace(/^JWT_SECRET=.*$/m, line) : `${content.trimEnd()}\n${line}\n`
  await writeFile('.env', next, 'utf8')
  console.log('JWT_SECRET gerado com 96 caracteres aleatórios.')
}

console.log('Confira DB_PASSWORD no .env (senha do root do seu MySQL).')
