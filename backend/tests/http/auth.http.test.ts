import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import * as activitiesRepository from '../../src/repositories/activities.repository.ts'
import * as usersRepository from '../../src/repositories/users.repository.ts'
import { hashPassword } from '../../src/utils/password.ts'
import { createTestApp } from '../helpers/app.ts'

vi.mock('../../src/repositories/users.repository.ts')
vi.mock('../../src/repositories/activities.repository.ts')

const users = vi.mocked(usersRepository)
const activities = vi.mocked(activitiesRepository)

let app: Awaited<ReturnType<typeof createTestApp>>
let passwordHash = ''

beforeAll(async () => {
  app = await createTestApp()
  passwordHash = await hashPassword('123456')
})

afterAll(async () => {
  await app.close()
})

function mockAdmin() {
  users.findByEmail.mockResolvedValue({
    id: 1,
    name: 'Administrador',
    email: 'admin@email.com',
    passwordHash,
  })
  activities.insert.mockResolvedValue('evento')
}

describe('POST /auth/login', () => {
  it('200 com token válido e usuário sem hash de senha', async () => {
    mockAdmin()
    const response = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'admin@email.com', password: '123456' },
    })

    expect(response.statusCode).toBe(200)
    const body = response.json()
    expect(body.user).toEqual({ id: 1, name: 'Administrador', email: 'admin@email.com' })
    expect(response.body).not.toContain('scrypt')
    expect(app.jwt.verify<{ email: string }>(body.token).email).toBe('admin@email.com')
  })

  it('401 com senha errada', async () => {
    mockAdmin()
    const response = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'admin@email.com', password: 'errada' },
    })
    expect(response.statusCode).toBe(401)
    expect(response.json()).toEqual({ message: 'E-mail ou senha inválidos.' })
  })

  it.each([
    [{ email: 'nao-e-email', password: 'x' }, 'Informe um e-mail válido.'],
    [{ email: 'admin@email.com' }, 'Informe a senha.'],
    [{ email: 'admin@email.com', password: '' }, 'Informe a senha.'],
  ])('400 para corpo inválido %#', async (payload, message) => {
    const response = await app.inject({ method: 'POST', url: '/auth/login', payload })
    expect(response.statusCode).toBe(400)
    expect(response.json()).toEqual({ message })
  })

  it('429 depois de 10 tentativas no mesmo minuto', async () => {
    mockAdmin()
    const isolated = await createTestApp()
    const statuses: number[] = []
    for (let attempt = 0; attempt < 11; attempt += 1) {
      const response = await isolated.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { email: 'admin@email.com', password: 'errada' },
      })
      statuses.push(response.statusCode)
    }
    await isolated.close()

    expect(statuses.slice(0, 10).every((status) => status === 401)).toBe(true)
    expect(statuses[10]).toBe(429)
  })
})
