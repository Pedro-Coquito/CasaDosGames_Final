import type { LoginResult } from '../types/user'
import { isTokenValid } from './token'

// O token assinado pela API fica no localStorage e vai no cabeçalho Authorization de cada chamada.
const KEYS = {
  token: 'authToken',
  email: 'userEmail',
  name: 'userName',
} as const

export interface Session {
  token: string
  email: string
  name: string
}

/** Devolve a sessão só se existir token e ele ainda não tiver vencido. */
export function readSession(): Session | null {
  const token = localStorage.getItem(KEYS.token) ?? ''
  if (!token || !isTokenValid(token)) return null
  return {
    token,
    email: localStorage.getItem(KEYS.email) ?? '',
    name: localStorage.getItem(KEYS.name) ?? '',
  }
}

export function saveSession({ token, user }: LoginResult) {
  localStorage.setItem(KEYS.token, token)
  localStorage.setItem(KEYS.email, user.email)
  localStorage.setItem(KEYS.name, user.name)
}

export function clearSession() {
  localStorage.removeItem(KEYS.token)
  localStorage.removeItem(KEYS.email)
  localStorage.removeItem(KEYS.name)
  // Chave da versão anterior, quando o login era só um marcador no navegador.
  localStorage.removeItem('isLogged')
}
