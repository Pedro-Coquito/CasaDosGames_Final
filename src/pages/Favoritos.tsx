import { Link } from 'react-router-dom'
import Feedback from '../components/Feedback/Feedback'
import GameCover from '../components/GameCover/GameCover'
import { useFavoriteGames } from '../hooks/useFavoriteGames'
import styles from './Favoritos.module.css'

export default function Favoritos() {
  const { games: favorites, loading, error, retry, remove } = useFavoriteGames()

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>Meus favoritos</h1>
        <p className={styles.subtitle}>
          Os ids favoritados ficam neste navegador. A API devolve só esses jogos, não o catálogo inteiro.
        </p>
      </header>

      {loading && <Feedback tone="loading" message="Carregando favoritos..." />}
      {!loading && error && <Feedback tone="error" message={error} onRetry={retry} />}
      {!loading && !error && favorites.length === 0 && (
        <Feedback
          tone="empty"
          message="Você ainda não favoritou nenhum jogo. Abra o catálogo e escolha um título."
        />
      )}

      {!loading && !error && favorites.length > 0 && (
        <div className={styles.grid}>
          {favorites.map((game) => (
            <article key={game.id} className={styles.card}>
              <GameCover game={game} className={styles.cover} />
              <div className={styles.cardContent}>
                <span className={styles.genreBadge}>{game.genre}</span>
                <h3>{game.title}</h3>
                <p>{game.short_description}</p>
              </div>
              <div className={styles.actions}>
                <Link to={`/jogos/${game.id}`} className={styles.detailsButton}>
                  Ver detalhes
                </Link>
                <button type="button" className={styles.removeButton} onClick={() => remove(game.id)}>
                  Remover
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
