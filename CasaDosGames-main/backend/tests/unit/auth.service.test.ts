import { beforeAll, describe, expect, it, vi } from 'vitest'
import * as activitiesRepository from '../../src/repositories/activities.repository.ts'
import * as usersRepository from '../../src/repositories/users.repository.ts'
import { login } from '../../src/services/auth.service.ts'
import { hashPassword } from '../../src/utils/password.ts'

vi.mock('../../src/repositories/users.repository.ts')
vi.mock('../../src/repositories/activities.repository.ts')

const users = vi.mocked(usersRepository)
const activities = vi.mocked(activitiesRepository)

let passwordHash = ''
beforeAll(async () => {
  passwordHash = await hashPassword('123456')
})

describe('login', () => {
  it('devolve o usuário sem o hash da senha e registra auth.login', async () => {
    users.findByEmail.mockResolvedValue({
      id: 1,
      name: 'Administrador',
      email: 'admin@email.com',
      passwordHash,
    })
    activities.insert.mockResolvedValue('abc')

    const user = await login({ email: ' ADMIN@email.com ', password: '123456' })

    expect(users.findByEmail).toHaveBeenCalledWith('admin@email.com')
    expect(user).toEqual({ id: 1, name: 'Administrador', email: 'admin@email.com' })
    expect(activities.insert.mock.calls[0][0]).toMatchObject({
      action: 'auth.login',
      actor: 'admin@email.com',
    })
  })

  it('senha errada: 401 e registra auth.login_failed', async () => {
    users.findByEmail.mockResolvedValue({
      id: 1,
      name: 'Administrador',
      email: 'admin@email.com',
      passwordHash,
    })
    activities.insert.mockResolvedValue('abc')

    await expect(login({ email: 'admin@email.com', password: 'errada' })).rejects.toMatchObject({
      statusCode: 401,
      message: 'E-mail ou senha inválidos.',
    })
    expect(activities.insert.mock.calls[0][0]).toMatchObject({ action: 'auth.login_failed' })
  })

  it('e-mail inexistente: mesma mensagem da senha errada', async () => {
    users.findByEmail.mockResolvedValue(null)
    activities.insert.mockResolvedValue('abc')

    await expect(login({ email: 'ninguem@email.com', password: 'x' })).rejects.toMatchObject({
      statusCode: 401,
      message: 'E-mail ou senha inválidos.',
    })
  })
})
