import { describe, expect, it } from 'vitest'
import { isTokenValid, tokenExpiresAt } from './token'

function fakeToken(payload: object): string {
  const encode = (value: object) =>
    btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.assinatura`
}

describe('token da sessão', () => {
  it('lê o vencimento (exp) do token', () => {
    expect(tokenExpiresAt(fakeToken({ exp: 1_800_000_000 }))).toBe(1_800_000_000_000)
  })

  it('considera vencido o token com exp no passado', () => {
    const token = fakeToken({ exp: 1_000 })
    expect(isTokenValid(token, 2_000_000)).toBe(false)
    expect(isTokenValid(token, 999_000)).toBe(true)
  })

  it('trata token malformado ou sem exp como inválido', () => {
    expect(isTokenValid('abc')).toBe(false)
    expect(isTokenValid('a.###.c')).toBe(false)
    expect(isTokenValid(fakeToken({ sub: '1' }))).toBe(false)
  })
})
