import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ActivityList from '../components/ActivityList/ActivityList'
import Feedback from '../components/Feedback/Feedback'
import Pagination from '../components/Pagination/Pagination'
import { ACTION_OPTIONS, HISTORY_PAGE_SIZE } from '../constants/activities'
import { useActivities } from '../hooks/useActivities'
import type { ActivityAction } from '../types/activity'
import styles from './Historico.module.css'

function readGameId(value: string | null): number | undefined {
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : undefined
}

export default function Historico() {
  const [searchParams, setSearchParams] = useSearchParams()
  const gameId = readGameId(searchParams.get('gameId'))
  const [action, setAction] = useState<ActivityAction | ''>('')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const searchTimer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(searchTimer.current), [])

  const { activities, total, totalPages, loading, error, retry } = useActivities({
    page,
    limit: HISTORY_PAGE_SIZE,
    action,
    search,
    gameId,
  })

  function handleSearch(value: string) {
    setSearchInput(value)
    window.clearTimeout(searchTimer.current)
    searchTimer.current = window.setTimeout(() => {
      setSearch(value.trim())
      setPage(1)
    }, 300)
  }

  function handleAction(value: ActivityAction | '') {
    setAction(value)
    setPage(1)
  }

  function clearGameFilter() {
    setSearchParams({})
    setPage(1)
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>Histórico de atividades</h1>
        <p className={styles.subtitle}>
          Cadastros, edições, exclusões e logins registrados no MongoDB. Os jogos ficam no MySQL; o histórico
          continua aqui mesmo depois que um jogo é excluído.
        </p>
      </header>

      <div className={styles.filters}>
        <input
          type="text"
          placeholder="Buscar por título do jogo ou e-mail..."
          value={searchInput}
          maxLength={100}
          onChange={(event) => handleSearch(event.target.value)}
          className={styles.input}
        />
        <select
          value={action}
          onChange={(event) => handleAction(event.target.value as ActivityAction | '')}
          className={styles.input}
        >
          <option value="">Todas as ações</option>
          {ACTION_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {gameId && (
        <p className={styles.chip}>
          Mostrando só o jogo #{gameId}
          <button type="button" onClick={clearGameFilter} className={styles.chipButton}>
            Ver todos
          </button>
        </p>
      )}

      {loading && <Feedback tone="loading" message="Carregando histórico..." />}
      {!loading && error && <Feedback tone="error" message={error} onRetry={retry} />}
      {!loading && !error && activities.length === 0 && (
        <Feedback tone="empty" message="Nenhuma atividade encontrada para esse filtro." />
      )}

      {!loading && !error && activities.length > 0 && (
        <>
          <p className={styles.count}>{total} atividade(s) encontrada(s)</p>
          <ActivityList activities={activities} />
        </>
      )}

      {!loading && !error && totalPages > 0 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
          label="Paginação do histórico"
        />
      )}
    </div>
  )
}
