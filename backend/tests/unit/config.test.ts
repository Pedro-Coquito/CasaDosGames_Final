import { afterEach, describe, expect, it, vi } from 'vitest'
import { readAuthConfig } from '../../src/config/auth.ts'

describe('configuração do JWT', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('exige JWT_SECRET definido e diferente do valor de exemplo', () => {
    vi.stubEnv('JWT_SECRET', '')
    expect(() => readAuthConfig()).toThrow(/JWT_SECRET/)
    vi.stubEnv('JWT_SECRET', 'troque-por-um-valor-longo-e-aleatorio')
    expect(() => readAuthConfig()).toThrow(/JWT_SECRET/)
  })

  it('exige pelo menos 32 caracteres', () => {
    vi.stubEnv('JWT_SECRET', 'curto')
    expect(() => readAuthConfig()).toThrow(/32 caracteres/)
  })

  it('usa 8h de validade quando JWT_EXPIRES_IN não é informado', () => {
    vi.stubEnv('JWT_SECRET', 'x'.repeat(40))
    vi.stubEnv('JWT_EXPIRES_IN', '')
    expect(readAuthConfig()).toEqual({ secret: 'x'.repeat(40), expiresIn: '8h' })
  })
})
