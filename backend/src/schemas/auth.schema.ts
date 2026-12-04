export const loginSchema = {
  body: {
    type: 'object',
    additionalProperties: false,
    required: ['email', 'password'],
    properties: {
      email: { type: 'string', format: 'email', maxLength: 120 },
      password: { type: 'string', minLength: 1, maxLength: 100 },
    },
  },
} as const
