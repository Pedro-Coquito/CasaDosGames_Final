import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ActivityList from '../components/ActivityList/ActivityList'
import Feedback from '../components/Feedback/Feedback'
import GameCover from '../components/GameCover/GameCover'
import { useActivities } from '../hooks/useActivities'
import { useFavoriteGames } from '../hooks/useFavoriteGames'
import { fetchGamesTotal } from '../services/api'
import { clearSession, readSession } from '../utils/session'
import styles from './Home.module.css'

export default function Home() {
  const navigate = useNavigate()
  const [session] = useState(readSession)
  const recent = useActivities({ page: 1, limit: 3 })
  const favorites = useFavoriteGames()
  const [totalGames, setTotalGames] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    // Só o total (COUNT no MySQL); a Home não precisa da lista de jogos.
    fetchGamesTotal()
      .then((total) => {
        if (!active) return
        setTotalGames(total)
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (!active) return
        setError(err instanceof Error ? err.message : 'Não foi possível carregar os jogos.')
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadKey])

  function retry() {
    setLoading(true)
    setError('')
    setReloadKey((current) => current + 1)
  }

  const favoriteGames = favorites.games

  function handleLogout() {
    clearSession()
    navigate('/login')
  }

  return (
    <div className={styles.container}>
      <div className={styles.contentWrapper}>
        <h1 className={styles.title}>Casa dos Games</h1>

        {session && (
          <p className={styles.welcomeUser}>
            Logado como: <strong>{session.name || session.email}</strong> ({session.email})
          </p>
        )}

        <p className={styles.description}>
          Catálogo para consultar, favoritar e cadastrar jogos. Jogos e usuários ficam no MySQL; o histórico
          de atividades fica no MongoDB.
        </p>

        {loading && <Feedback tone="loading" message="Carregando resumo..." />}
        {!loading && error && <Feedback tone="error" message={error} onRetry={retry} />}

        {!loading && !error && (
          <>
            <div className={styles.statsContainer}>
              <div className={styles.statCard}>
                <h3>{totalGames}</h3>
                <p>Jogos no catálogo</p>
              </div>
              <div className={styles.statCard}>
                <h3>{favorites.loading || favorites.error ? '–' : favoriteGames.length}</h3>
                <p>Meus favoritos</p>
              </div>
              <div className={styles.statCard}>
                <h3>{recent.loading || recent.error ? '–' : recent.total}</h3>
                <p>Atividades registradas</p>
              </div>
            </div>

            <div className={styles.favoritesSection}>
              <h2 className={styles.sectionTitle}>Jogos favoritos</h2>

              {favorites.loading && <Feedback tone="loading" message="Carregando favoritos..." />}
              {!favorites.loading && favorites.error && (
                <Feedback tone="error" message={favorites.error} onRetry={favorites.retry} />
              )}
              {!favorites.loading &&
                !favorites.error &&
                (favoriteGames.length === 0 ? (
                  <p className={styles.noFavorites}>
                    Você ainda não favoritou nenhum jogo. Abra o catálogo e marque um título.
                  </p>
                ) : (
                  <div className={styles.favoriteGrid}>
                    {favoriteGames.slice(0, 3).map((game) => (
                      <div key={game.id} className={styles.miniCard}>
                        <GameCover game={game} className={styles.miniCover} />
                        <div className={styles.miniCardInfo}>
                          <h4>{game.title}</h4>
                          <Link to={`/jogos/${game.id}`} className={styles.miniDetailsBtn}>
                            Ver
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
            </div>

            <div className={styles.favoritesSection}>
              <h2 className={styles.sectionTitle}>Atividade recente</h2>
              {recent.loading && <Feedback tone="loading" message="Carregando histórico..." />}
              {!recent.loading && recent.error && (
                <Feedback tone="error" message={recent.error} onRetry={recent.retry} />
              )}
              {!recent.loading && !recent.error && recent.activities.length === 0 && (
                <p className={styles.noFavorites}>Nenhuma atividade registrada ainda.</p>
              )}
              {!recent.loading && !recent.error && recent.activities.length > 0 && (
                <>
                  <ActivityList activities={recent.activities} />
                  <Link to="/historico" className={styles.historyLink}>
                    Ver histórico completo
                  </Link>
                </>
              )}
            </div>
          </>
        )}

        <div className={styles.actionsContainer}>
          <Link to="/jogos" className={styles.catalogLink}>
            Ir para o catálogo
          </Link>
          <Link to="/jogos/novo" className={styles.catalogLink}>
            Cadastrar jogo
          </Link>
          <button type="button" onClick={handleLogout} className={styles.logoutButton}>
            Sair
          </button>
        </div>
      </div>
    </div>
  )
}
