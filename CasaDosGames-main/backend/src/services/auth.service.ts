import { AppError } from '../errors/app-error.ts'
import * as usersRepository from '../repositories/users.repository.ts'
import type { LoginInput, PublicUser } from '../types/user.ts'
import { verifyPassword } from '../utils/password.ts'
import { recordActivity } from './activities.service.ts'

// Mesma mensagem para e-mail inexistente e senha errada, para não revelar quais e-mails existem.
const INVALID_CREDENTIALS = 'E-mail ou senha inválidos.'

export async function login(input: LoginInput): Promise<PublicUser> {
  const email = input.email.trim().toLowerCase()
  const user = await usersRepository.findByEmail(email)
  const valid = user ? await verifyPassword(input.password, user.passwordHash) : false

  if (!user || !valid) {
    await recordActivity({
      action: 'auth.login_failed',
      entity: { type: 'user', id: user?.id ?? null, title: email },
      actor: null,
    })
    throw new AppError(INVALID_CREDENTIALS, 401)
  }

  await recordActivity({
    action: 'auth.login',
    entity: { type: 'user', id: user.id, title: user.email },
    actor: user.email,
  })

  return { id: user.id, name: user.name, email: user.email }
}
