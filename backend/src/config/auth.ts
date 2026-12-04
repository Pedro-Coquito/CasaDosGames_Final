export interface AuthConfig {
  secret: string
  expiresIn: string
}

const PLACEHOLDER = 'troque-por-um-valor-longo-e-aleatorio'

/**
 * Segredo usado para assinar os tokens de login. Sem ele a API não sobe:
 * um segredo fraco ou conhecido permitiria forjar tokens.
 * O comando npm run setup:env gera um valor aleatório no .env.
 */
export function readAuthConfig(): AuthConfig {
  const secret = process.env.JWT_SECRET?.trim() ?? ''
  if (!secret || secret === PLACEHOLDER) {
    throw new Error(
      'Defina JWT_SECRET no arquivo .env (rode npm run setup:env para gerar um valor aleatório).',
    )
  }
  if (secret.length < 32) {
    throw new Error('JWT_SECRET precisa ter pelo menos 32 caracteres.')
  }

  return {
    secret,
    expiresIn: process.env.JWT_EXPIRES_IN?.trim() || '8h',
  }
}
