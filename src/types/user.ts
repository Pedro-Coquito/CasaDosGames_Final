export interface User {
  id: number
  name: string
  email: string
}

export interface LoginResult {
  token: string
  user: User
}
