import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import * as healthService from '../../src/services/health.service.ts'
import { createTestApp } from '../helpers/app.ts'

vi.mock('../../src/services/health.service.ts')

const health = vi.mocked(healthService)

let app: Awaited<ReturnType<typeof createTestApp>>

beforeAll(async () => {
  app = await createTestApp()
})

afterAll(async () => {
  await app.close()
})

describe('GET /health', () => {
  it('200 quando os dois bancos respondem, sem exigir token', async () => {
    health.checkHealth.mockResolvedValue({ status: 'ok', mysql: 'ok', mongodb: 'ok' })
    const response = await app.inject({ method: 'GET', url: '/health' })
    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ status: 'ok', mysql: 'ok', mongodb: 'ok' })
  })

  it('503 quando um banco está fora', async () => {
    health.checkHealth.mockResolvedValue({ status: 'degraded', mysql: 'ok', mongodb: 'indisponível' })
    const response = await app.inject({ method: 'GET', url: '/health' })
    expect(response.statusCode).toBe(503)
  })
})

describe('rotas e CORS', () => {
  it('404 em JSON para rota inexistente', async () => {
    const response = await app.inject({ method: 'GET', url: '/nao-existe' })
    expect(response.statusCode).toBe(404)
    expect(response.json()).toEqual({ message: 'Rota não encontrada.' })
  })

  it('libera o frontend local e o cabeçalho Authorization', async () => {
    const response = await app.inject({
      method: 'OPTIONS',
      url: '/games/paginated',
      headers: {
        origin: 'http://localhost:5173',
        'access-control-request-method': 'GET',
        'access-control-request-headers': 'authorization',
      },
    })
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173')
    expect(String(response.headers['access-control-allow-headers'])).toMatch(/Authorization/)
  })

  it('não libera origem externa', async () => {
    const response = await app.inject({
      method: 'OPTIONS',
      url: '/games/paginated',
      headers: { origin: 'https://site-externo.com', 'access-control-request-method': 'GET' },
    })
    expect(response.headers['access-control-allow-origin']).toBeUndefined()
  })
})
