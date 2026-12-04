/**
 * Lê o campo exp (segundos desde 1970) do payload de um JWT, sem validar assinatura.
 * A assinatura é conferida pela API; aqui só evitamos manter na tela uma sessão já vencida.
 */
export function tokenExpiresAt(token: string): number | null {
  const payload = token.split('.')[1]
  if (!payload) return null

  try {
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const data: unknown = JSON.parse(atob(padded))
    if (data && typeof data === 'object' && 'exp' in data && typeof data.exp === 'number') {
      return data.exp * 1000
    }
    return null
  } catch {
    return null
  }
}

export function isTokenValid(token: string, now = Date.now()): boolean {
  const expiresAt = tokenExpiresAt(token)
  return expiresAt !== null && expiresAt > now
}
