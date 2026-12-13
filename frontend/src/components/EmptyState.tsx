import type { ReactNode } from 'react'

type Props = {
  icon: ReactNode
  title: string
  message?: string
  action?: ReactNode
}

export function EmptyState({ icon, title, message, action }: Props) {
  return (
    <div className="empty-state">
      <span className="state-icon" aria-hidden="true">{icon}</span>
      <h2>{title}</h2>
      {message && <p className="state-message">{message}</p>}
      {action}
    </div>
  )
}
