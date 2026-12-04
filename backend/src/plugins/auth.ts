import fastifyJwt from '@fastify/jwt'
import type { FastifyInstance, FastifyRequest } from 'fastify'
import fp from 'fastify-plugin'
import { AppError } from '../errors/app-error.ts'

export interface TokenPayload {
  sub: string
  email: string
  name: string
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: TokenPayload
    user: TokenPayload
  }
}

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest) => Promise<void>
  }
}

interface AuthPluginOptions {
  secret: string
  expiresIn: string
}

/**
 * Registra o JWT e o hook `authenticate`, usado pelas rotas protegidas.
 * Token ausente, adulterado ou vencido vira 401 com a mesma mensagem.
 */
export const authPlugin = fp<AuthPluginOptions>(async (app: FastifyInstance, options) => {
  await app.register(fastifyJwt, {
    secret: options.secret,
    sign: { expiresIn: options.expiresIn },
  })

  app.decorate('authenticate', async (request: FastifyRequest) => {
    try {
      await request.jwtVerify()
    } catch {
      throw new AppError('Sessão inválida ou expirada. Faça login novamente.', 401)
    }
  })
})
