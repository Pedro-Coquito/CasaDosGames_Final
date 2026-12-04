import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { login } from '../services/api'
import { saveSession } from '../utils/session'
import styles from './Login.module.css'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const expired = searchParams.get('sessao') === 'expirada'

  async function handleLogin(event: FormEvent) {
    event.preventDefault()

    if (!email.trim() || !password) {
      setError('Preencha e-mail e senha.')
      return
    }

    setLoading(true)
    setError('')

    try {
      // A API confere o e-mail na tabela users (MySQL), compara o hash da senha e devolve um token assinado.
      const result = await login(email.trim(), password)
      saveSession(result)
      navigate('/', { replace: true })
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.')
      setLoading(false)
    }
  }

  return (
    <div className={styles.container}>
      <form onSubmit={handleLogin} className={styles.form} noValidate>
        <h2 className={styles.title}>Casa dos Games</h2>
        <p className={styles.subtitle}>Entre para acessar o catálogo.</p>

        <div className={styles.inputGroup}>
          <label className={styles.label} htmlFor="login-email">
            E-mail
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={styles.input}
            placeholder="admin@email.com"
          />
        </div>

        <div className={styles.inputGroup}>
          <label className={styles.label} htmlFor="login-password">
            Senha
          </label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={styles.input}
            placeholder="******"
          />
        </div>

        {expired && !error && (
          <p className={styles.notice} role="status">
            Sua sessão expirou. Entre de novo para continuar.
          </p>
        )}
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        <button type="submit" className={styles.button} disabled={loading}>
          {loading ? 'Entrando...' : 'Entrar'}
        </button>
        <p className={styles.hint}>Conta de teste criada pelo db:setup: admin@email.com / 123456</p>
      </form>
    </div>
  )
}
