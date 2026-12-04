import { describe, expect, it } from 'vitest'
import { hashPassword, verifyPassword } from '../../src/utils/password.ts'

describe('hash de senha (scrypt)', () => {
  it('confere a senha certa e recusa a errada', async () => {
    const hash = await hashPassword('123456')
    expect(await verifyPassword('123456', hash)).toBe(true)
    expect(await verifyPassword('1234567', hash)).toBe(false)
  })

  it('não guarda a senha em texto e usa sal diferente a cada hash', async () => {
    const first = await hashPassword('123456')
    const second = await hashPassword('123456')
    expect(first).not.toContain('123456')
    expect(first).toMatch(/^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/)
    expect(first).not.toBe(second)
  })

  it('recusa hash em formato desconhecido', async () => {
    expect(await verifyPassword('123456', 'md5$abc')).toBe(false)
    expect(await verifyPassword('123456', '')).toBe(false)
  })
})
