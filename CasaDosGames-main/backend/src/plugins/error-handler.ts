import type { FastifyError, FastifyInstance } from 'fastify'
import { AppError } from '../errors/app-error.ts'

const FIELD_MESSAGES: Record<string, string> = {
  title: 'Informe um título com pelo menos 2 caracteres.',
  short_description: 'Informe uma descrição com pelo menos 10 caracteres.',
  genre: 'Informe o gênero.',
  platform: 'Informe a plataforma.',
  thumbnail: 'A imagem precisa ser uma URL que comece com http:// ou https://.',
  game_url: 'O link do jogo precisa ser uma URL que comece com http:// ou https://.',
  page: 'A página precisa ser um número inteiro a partir de 1.',
  limit: 'O limite precisa ser um número inteiro entre 1 e 50.',
  search: 'A busca pode ter no máximo 100 caracteres.',
  sort: 'Ordenação inválida.',
  id: 'Identificador inválido.',
  email: 'Informe um e-mail válido.',
  password: 'Informe a senha.',
  action: 'Tipo de atividade inválido.',
  gameId: 'O id do jogo precisa ser um número inteiro a partir de 1.',
  ids: 'Informe de 1 a 100 ids numéricos separados por vírgula.',
}

// Erros que o próprio Fastify gera antes de chegar na rota (corpo vazio, JSON quebrado etc.).
const FRAMEWORK_MESSAGES: Record<string, string> = {
  FST_ERR_CTP_EMPTY_JSON_BODY: 'Envie os dados no corpo da requisição em JSON.',
  FST_ERR_CTP_INVALID_JSON_BODY: 'O corpo da requisição não é um JSON válido.',
  FST_ERR_CTP_INVALID_MEDIA_TYPE: 'Envie os dados com Content-Type: application/json.',
  FST_ERR_CTP_BODY_TOO_LARGE: 'O corpo da requisição é grande demais.',
}

function validationField(issue: { instancePath?: string; params?: unknown }): string {
  const fromPath = (issue.instancePath ?? '').split('/').filter(Boolean).at(-1)
  if (fromPath) return fromPath

  if (issue.params && typeof issue.params === 'object' && 'missingProperty' in issue.params) {
    const missing = (issue.params as { missingProperty?: unknown }).missingProperty
    if (typeof missing === 'string') return missing
  }

  return ''
}

export function validationMessage(error: FastifyError): string {
  const issue = error.validation?.[0]
  if (!issue) return 'Dados inválidos.'
  if (issue.keyword === 'additionalProperties') return 'Há campos que esta rota não aceita.'

  const field = validationField(issue)
  if (!field && issue.keyword === 'type') return 'Envie os dados no formato JSON.'
  return FIELD_MESSAGES[field] ?? 'Dados inválidos.'
}

export function registerErrorHandler(app: FastifyInstance) {
  app.setNotFoundHandler((_request, reply) => {
    return reply.status(404).send({ message: 'Rota não encontrada.' })
  })

  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({ message: error.message })
    }

    if (error.validation) {
      return reply.status(400).send({ message: validationMessage(error) })
    }

    const statusCode = error.statusCode && error.statusCode >= 400 ? error.statusCode : 500
    if (statusCode >= 500) {
      // O detalhe (stack, SQL, mensagem do driver) fica só no log do servidor.
      request.log.error(error)
      return reply.status(500).send({ message: 'Erro interno ao processar a requisição.' })
    }

    request.log.warn({ code: error.code, statusCode }, error.message)
    const message =
      statusCode === 429
        ? 'Muitas tentativas seguidas. Aguarde um minuto e tente de novo.'
        : (FRAMEWORK_MESSAGES[error.code] ?? 'Não foi possível concluir a operação.')
    return reply.status(statusCode).send({ message })
  })
}
