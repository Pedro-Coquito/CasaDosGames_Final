import { Link } from 'react-router-dom'
import { ACTION_LABELS, FIELD_LABELS } from '../../constants/activities'
import type { Activity } from '../../types/activity'
import styles from './ActivityList.module.css'

interface ActivityListProps {
  activities: Activity[]
  /** Na tela de detalhe o jogo já está no topo, então o título vira texto simples. */
  linkEntities?: boolean
}

const DATE_FORMAT = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'medium',
})

const TONE: Record<Activity['action'], string> = {
  'game.created': styles.created,
  'game.updated': styles.updated,
  'game.deleted': styles.deleted,
  'auth.login': styles.login,
  'auth.login_failed': styles.failed,
}

function authorLabel(activity: Activity): string {
  if (activity.details.source === 'seed') return 'carga inicial (seed)'
  return activity.actor ?? 'não identificado'
}

function Summary({ activity }: { activity: Activity }) {
  const { details } = activity

  if (activity.action === 'game.created') {
    return (
      <p className={styles.summary}>
        {details.genre} · {details.platform}
      </p>
    )
  }

  if (activity.action === 'game.updated') {
    const changes = Object.entries(details.changes ?? {})
    if (changes.length === 0 && !details.thumbnailChanged) {
      return <p className={styles.summary}>Salvo sem alterar campos.</p>
    }
    return (
      <ul className={styles.changes}>
        {changes.map(([field, change]) => (
          <li key={field}>
            <strong>{FIELD_LABELS[field] ?? field}:</strong>{' '}
            <span className={styles.from}>{change.from || '(vazio)'}</span>
            {' → '}
            <span className={styles.to}>{change.to || '(vazio)'}</span>
          </li>
        ))}
        {details.thumbnailChanged && <li>Imagem de capa atualizada</li>}
      </ul>
    )
  }

  if (activity.action === 'game.deleted') {
    const snapshot = details.snapshot
    return (
      <p className={styles.summary}>
        Removido do catálogo. Cópia guardada no histórico
        {snapshot ? `: ${snapshot.genre} · ${snapshot.platform}` : ''}.
      </p>
    )
  }

  if (activity.action === 'auth.login_failed') {
    return <p className={styles.summary}>E-mail ou senha não conferem.</p>
  }

  return <p className={styles.summary}>Entrada no sistema.</p>
}

export default function ActivityList({ activities, linkEntities = true }: ActivityListProps) {
  return (
    <ol className={styles.list}>
      {activities.map((activity) => {
        const isGame = activity.entity.type === 'game' && activity.entity.id !== null
        const canLink = linkEntities && isGame && activity.action !== 'game.deleted'

        return (
          <li key={activity.id} className={styles.item}>
            <div className={styles.header}>
              <span className={`${styles.badge} ${TONE[activity.action]}`}>
                {ACTION_LABELS[activity.action]}
              </span>
              {canLink ? (
                <Link to={`/jogos/${activity.entity.id}`} className={styles.entity}>
                  {activity.entity.title}
                </Link>
              ) : (
                <span className={styles.entity}>{activity.entity.title}</span>
              )}
              <time className={styles.time} dateTime={activity.createdAt}>
                {DATE_FORMAT.format(new Date(activity.createdAt))}
              </time>
            </div>
            <Summary activity={activity} />
            <p className={styles.author}>Autor: {authorLabel(activity)}</p>
          </li>
        )
      })}
    </ol>
  )
}
