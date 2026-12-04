import { GENRE_COLORS } from '../../constants/catalog'
import type { Game } from '../../types/game'
import styles from './GameCover.module.css'

interface GameCoverProps {
  game: Pick<Game, 'title' | 'genre' | 'thumbnail'>
  className?: string
}

/**
 * Mostra a imagem do jogo quando existe uma URL.
 * Sem imagem, desenha uma capa com a cor do gênero, o título e o gênero,
 * em vez de a API gravar e enviar uma imagem gerada em cada resposta.
 */
function initials(title: string): string {
  const words = title.split(/\s+/).filter((word) => /^[\p{L}\p{N}]/u.test(word))
  return words
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')
}

export default function GameCover({ game, className = '' }: GameCoverProps) {
  if (game.thumbnail) {
    return <img src={game.thumbnail} alt={game.title} className={className} loading="lazy" />
  }

  return (
    <div
      className={`${styles.placeholder} ${className}`}
      style={{ backgroundColor: GENRE_COLORS[game.genre] ?? '#323238' }}
      role="img"
      aria-label={`Capa de ${game.title}`}
    >
      <span className={styles.title}>{game.title}</span>
      <span className={styles.genre}>{game.genre}</span>
      <span className={styles.initials} aria-hidden="true">
        {initials(game.title)}
      </span>
    </div>
  )
}
