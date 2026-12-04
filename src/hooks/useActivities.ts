import { useEffect, useState } from 'react'
import { fetchActivities } from '../services/api'
import type { Activity, ActivityAction } from '../types/activity'

interface UseActivitiesArgs {
  page: number
  limit: number
  action?: ActivityAction | ''
  search?: string
  gameId?: number
}

/** Estado de uma listagem paginada do histórico (MongoDB), no mesmo molde de usePaginatedGames. */
export function useActivities({ page, limit, action = '', search = '', gameId }: UseActivitiesArgs) {
  const [activities, setActivities] = useState<Activity[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const requestKey = `${page}\n${limit}\n${action}\n${search}\n${gameId ?? ''}\n${reloadKey}`
  const [trackedKey, setTrackedKey] = useState(requestKey)

  if (trackedKey !== requestKey) {
    setTrackedKey(requestKey)
    setLoading(true)
    setError('')
  }

  useEffect(() => {
    let active = true

    fetchActivities({ page, limit, action, search, gameId })
      .then((result) => {
        if (!active) return
        setActivities(result.data)
        setTotal(result.total)
        setTotalPages(result.totalPages)
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (!active) return
        setActivities([])
        setTotal(0)
        setTotalPages(0)
        setError(err instanceof Error ? err.message : 'Não foi possível carregar o histórico.')
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [page, limit, action, search, gameId, reloadKey])

  function retry() {
    setReloadKey((current) => current + 1)
  }

  return { activities, total, totalPages, loading, error, retry }
}
