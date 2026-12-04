import type { FastifyPluginAsync } from 'fastify'
import { list } from '../controllers/activities.controller.ts'
import { listActivitiesQuerySchema } from '../schemas/activities.schema.ts'

export const activityRoutes: FastifyPluginAsync = async (app) => {
  app.get('/activities', { schema: listActivitiesQuerySchema }, list)
}
