import cors from '@fastify/cors'
import rateLimit from '@fastify/rate-limit'
import Fastify, { type FastifyServerOptions } from 'fastify'
import { readAuthConfig } from './config/auth.ts'
import { authPlugin } from './plugins/auth.ts'
import { registerErrorHandler } from './plugins/error-handler.ts'
import { activityRoutes } from './routes/activities.routes.ts'
import { authRoutes } from './routes/auth.routes.ts'
import { gameRoutes } from './routes/games.routes.ts'
import { healthRoutes } from './routes/health.routes.ts'

export interface BuildAppOptions {
  logger?: FastifyServerOptions['logger']
  jwtSecret?: string
  jwtExpiresIn?: string
}

const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/

/**
 * Monta a aplicação sem abrir porta e sem tocar nos bancos.
 * O server.ts usa esta função para subir a API; os testes usam a mesma função com app.inject().
 */
export async function buildApp(options: BuildAppOptions = {}) {
  const auth = options.jwtSecret
    ? { secret: options.jwtSecret, expiresIn: options.jwtExpiresIn ?? '8h' }
    : readAuthConfig()

  const app = Fastify({
    logger: options.logger ?? true,
    ajv: {
      customOptions: {
        coerceTypes: 'array',
        useDefaults: true,
        removeAdditional: false,
        allErrors: false,
      },
    },
  })

  registerErrorHandler(app)

  await app.register(cors, {
    origin(origin, callback) {
      callback(null, !origin || LOCAL_ORIGIN.test(origin))
    },
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
  await app.register(rateLimit, { global: false })
  await app.register(authPlugin, auth)

  // Rotas públicas.
  await app.register(healthRoutes)
  await app.register(authRoutes)

  // Rotas que exigem token válido no cabeçalho Authorization: Bearer <token>.
  await app.register(async (privateApp) => {
    privateApp.addHook('onRequest', privateApp.authenticate)
    await privateApp.register(gameRoutes)
    await privateApp.register(activityRoutes)
  })

  return app
}
