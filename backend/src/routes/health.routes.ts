import type { FastifyPluginAsync } from 'fastify'
import { checkHealth } from '../services/health.service.ts'

export const healthRoutes: FastifyPluginAsync = async (app) => {
  app.get('/health', async (_request, reply) => {
    const health = await checkHealth()
    return reply.status(health.status === 'ok' ? 200 : 503).send(health)
  })
}
