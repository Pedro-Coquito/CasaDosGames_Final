import type { FastifyReply, FastifyRequest } from 'fastify'
import { login } from '../services/auth.service.ts'
import type { LoginInput } from '../types/user.ts'

export async function signIn(request: FastifyRequest<{ Body: LoginInput }>, reply: FastifyReply) {
  const user = await login(request.body)
  // O token carrega só o necessário para identificar o autor das alterações.
  const token = await reply.jwtSign({ sub: String(user.id), email: user.email, name: user.name })
  return { token, user }
}
