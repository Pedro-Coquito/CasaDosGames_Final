import { useEffect, useState } from 'react'
import { fetchGamesByIds } from '../services/api'
import type { Game } from '../types/game'
import { readFavoriteIds, removeFavoriteId, writeFavoriteIds } from '../utils/favorites'

/**
 * Carrega da API só os jogos favoritados (os ids ficam no localStorage).
 * Ids de jogos que já foram excluídos são retirados da lista local.
 */
export function useFavoriteGames() {
  const [ids] = useState(readFavoriteIds)
  const [games, setGames] = useState<Game[]>([])
  const [loading, setLoading] = useState(ids.length > 0)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [trackedKey, setTrackedKey] = useState(reloadKey)

  if (trackedKey !== reloadKey) {
    setTrackedKey(reloadKey)
    setLoading(ids.length > 0)
    setError('')
  }

  useEffect(() => {
    if (ids.length === 0) return
    let active = true

    fetchGamesByIds(ids)
      .then((found) => {
        if (!active) return
        setGames(found)
        setLoading(false)
        const existing = new Set(found.map((game) => game.id))
        if (existing.size < ids.length) {
          writeFavoriteIds(readFavoriteIds().filter((id) => existing.has(id)))
        }
      })
      .catch((err: unknown) => {
        if (!active) return
        setError(err instanceof Error ? err.message : 'Não foi possível carregar os favoritos.')
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [ids, reloadKey])

  function remove(id: number) {
    removeFavoriteId(id)
    setGames((current) => current.filter((game) => game.id !== id))
  }

  function retry() {
    setReloadKey((current) => current + 1)
  }

  return { games, loading, error, retry, remove }
}
