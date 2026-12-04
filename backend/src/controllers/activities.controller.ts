import type { FastifyRequest } from 'fastify'
import { listActivities } from '../services/activities.service.ts'
import type { ListActivitiesQuery } from '../types/activity.ts'

export async function list(request: FastifyRequest<{ Querystring: ListActivitiesQuery }>) {
  return listActivities(request.query)
}
