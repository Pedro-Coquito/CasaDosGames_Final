import { ACTIVITY_ACTIONS } from '../types/activity.ts'

export const listActivitiesQuerySchema = {
  querystring: {
    type: 'object',
    additionalProperties: false,
    properties: {
      page: { type: 'integer', minimum: 1, default: 1 },
      limit: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
      action: { type: 'string', enum: ['', ...ACTIVITY_ACTIONS], default: '' },
      gameId: { type: 'integer', minimum: 1 },
      search: { type: 'string', maxLength: 100, default: '' },
    },
  },
} as const
