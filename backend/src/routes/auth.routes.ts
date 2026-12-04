import type { FastifyPluginAsync } from 'fastify'
import { signIn } from '../controllers/auth.controller.ts'
import { loginSchema } from '../schemas/auth.schema.ts'

export const LOGIN_RATE_LIMIT = { max: 10, timeWindow: '1 minute' } as const

export const authRoutes: FastifyPluginAsync = async (app) => {
  // Limite por IP contra tentativa de senha em sequência.
  app.post('/auth/login', { schema: loginSchema, config: { rateLimit: LOGIN_RATE_LIMIT } }, signIn)
}
