/** Linha da tabela users. passwordHash nunca sai da camada de serviço. */
export interface UserRecord {
  id: number
  name: string
  email: string
  passwordHash: string
}

/** O que a API devolve depois do login. */
export interface PublicUser {
  id: number
  name: string
  email: string
}

export interface LoginInput {
  email: string
  password: string
}
