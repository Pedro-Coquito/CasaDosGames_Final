import { buildApp } from '../../src/app.ts'

export const TEST_JWT_SECRET = 'segredo-somente-para-testes-automatizados-0123456789'

/** App completo (rotas, schemas, erros, CORS, JWT), sem banco e sem abrir porta. */
export async function createTestApp() {
  const app = await buildApp({ logger: false, jwtSecret: TEST_JWT_SECRET })
  await app.ready()
  return app
}

type TestApp = Awaited<ReturnType<typeof createTestApp>>

export function authHeader(app: TestApp, email = 'admin@email.com') {
  const token = app.jwt.sign({ sub: '1', email, name: 'Administrador' })
  return { authorization: `Bearer ${token}` }
}
