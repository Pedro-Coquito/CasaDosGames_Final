/**
 * Gera evidências reais dos fluxos exigidos na N2 chamando a API que está rodando.
 * Uso: npm run server (em outro terminal) e depois npm run evidencias
 *
 * O relatório vai para docs/evidencias/api-<data>.md com método, rota, status esperado,
 * status recebido, duração e um resumo da resposta de cada chamada.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const API = process.env.EVIDENCE_API_URL?.trim() || 'http://localhost:3333'
const EMAIL = 'admin@email.com'
const PASSWORD = '123456'

let token = ''

interface Step {
  title: string
  method: string
  path: string
  expected: number
  status: number
  ms: number
  body: unknown
}

const steps: Step[] = []

function trim(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(trim)
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        key === 'token' && typeof item === 'string' ? `${item.slice(0, 20)}… (token JWT)` : trim(item),
      ]),
    )
  }
  return value
}

async function call(
  title: string,
  method: string,
  route: string,
  expected: number,
  body?: unknown,
  options: { auth?: boolean } = {},
) {
  const useAuth = options.auth ?? true
  const started = performance.now()
  const response = await fetch(`${API}${route}`, {
    method,
    headers: {
      ...(useAuth && token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  const ms = Number((performance.now() - started).toFixed(1))
  let parsed: unknown = text
  try {
    parsed = text ? JSON.parse(text) : null
  } catch {
    // resposta sem JSON (204, por exemplo)
  }

  const step: Step = { title, method, path: route, expected, status: response.status, ms, body: trim(parsed) }
  steps.push(step)
  const mark = step.status === expected ? 'OK ' : 'ERRO'
  console.log(`${mark} ${method.padEnd(6)} ${route} -> ${step.status} (esperado ${expected}) ${ms} ms`)
  return parsed as Record<string, unknown>
}

function stamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
}

function toMarkdown(startedAt: Date): string {
  const lines: string[] = [
    '# Evidências da API (gerado por npm run evidencias)',
    '',
    `- Data: ${startedAt.toLocaleString('pt-BR')}`,
    `- API: ${API}`,
    `- Resultado: ${steps.filter((s) => s.status === s.expected).length} de ${steps.length} chamadas com o status esperado`,
    '',
    '| # | Passo | Método | Rota | Esperado | Recebido | Duração |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...steps.map(
      (s, i) =>
        `| ${i + 1} | ${s.title} | ${s.method} | \`${s.path}\` | ${s.expected} | ${s.status} | ${s.ms} ms |`,
    ),
    '',
    '## Respostas',
    '',
  ]

  steps.forEach((s, i) => {
    lines.push(
      `### ${i + 1}. ${s.title}`,
      '',
      `\`${s.method} ${s.path}\` → **${s.status}** em ${s.ms} ms`,
      '',
    )
    if (s.body !== null && s.body !== '') {
      lines.push('```json', JSON.stringify(s.body, null, 2).slice(0, 2500), '```', '')
    }
  })
  return lines.join('\n')
}

async function main() {
  const startedAt = new Date()
  const title = `Evidência N2 ${stamp(startedAt)}`

  await call('Saúde dos dois bancos', 'GET', '/health', 200, undefined, { auth: false })
  await call('Catálogo sem token', 'GET', '/games/paginated?page=1&limit=5', 401, undefined, { auth: false })
  await call(
    'Login com senha errada',
    'POST',
    '/auth/login',
    401,
    { email: EMAIL, password: 'senha-errada' },
    { auth: false },
  )
  const session = await call(
    'Login válido (usuário no MySQL)',
    'POST',
    '/auth/login',
    200,
    { email: EMAIL, password: PASSWORD },
    { auth: false },
  )
  token = typeof session?.token === 'string' ? session.token : ''
  if (!token) throw new Error('A API não devolveu o token de login.')

  await call('Página 1, 5 por página, sem filtro', 'GET', '/games/paginated?page=1&limit=5&search=', 200)
  await call('Busca por "neon"', 'GET', '/games/paginated?page=1&limit=5&search=neon', 200)
  await call('Página 2 ordenada por nome', 'GET', '/games/paginated?page=2&limit=5&sort=title-asc', 200)
  await call('Filtro por gênero Shooter', 'GET', '/games/paginated?page=1&limit=5&genre=Shooter', 200)
  await call('Página inválida', 'GET', '/games/paginated?page=0&limit=5', 400)
  await call('Favoritos: só os ids pedidos', 'GET', '/games/by-ids?ids=1,2,3', 200)

  const game = {
    title,
    short_description: 'Jogo criado pelo script de evidências para testar o CRUD completo.',
    genre: 'Racing',
    platform: 'PC',
  }
  const created = await call('Cadastro (INSERT no MySQL + evento no MongoDB)', 'POST', '/games', 201, game)
  const id = Number(created?.id)
  if (!Number.isInteger(id)) throw new Error('A API não devolveu o id do jogo criado.')

  await call('Cadastro com título repetido', 'POST', '/games', 409, game)
  await call('Cadastro sem campos obrigatórios', 'POST', '/games', 400, { title: 'A' })
  await call('Consulta por id', 'GET', `/games/${id}`, 200)
  await call('Edição (UPDATE no MySQL + diff no MongoDB)', 'PUT', `/games/${id}`, 200, {
    ...game,
    title: `${title} (editado)`,
    platform: 'Web Browser',
  })
  await call('Histórico do jogo lido do MongoDB', 'GET', `/activities?gameId=${id}`, 200)
  await call('Exclusão (DELETE no MySQL + cópia no MongoDB)', 'DELETE', `/games/${id}`, 204)
  await call('Consulta do jogo excluído', 'GET', `/games/${id}`, 404)
  await call('Histórico continua no MongoDB após a exclusão', 'GET', `/activities?gameId=${id}`, 200)
  await call(
    'Histórico filtrado por login recusado',
    'GET',
    '/activities?action=auth.login_failed&limit=5',
    200,
  )
  await call('Histórico com filtro inválido', 'GET', '/activities?action=qualquer', 400)

  const folder = path.join(process.cwd(), 'docs', 'evidencias')
  await mkdir(folder, { recursive: true })
  const file = path.join(folder, `api-${stamp(startedAt)}.md`)
  await writeFile(file, toMarkdown(startedAt), 'utf8')

  const failed = steps.filter((s) => s.status !== s.expected)
  console.log(`\nRelatório salvo em ${path.relative(process.cwd(), file)}`)
  if (failed.length > 0) {
    console.error(`${failed.length} chamada(s) com status diferente do esperado.`)
    process.exitCode = 1
  }
}

main().catch((error: unknown) => {
  console.error('Não foi possível gerar as evidências. A API está rodando em', API, '?')
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
