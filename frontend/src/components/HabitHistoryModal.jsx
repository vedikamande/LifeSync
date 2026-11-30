import { useEffect, useState } from 'react'
import { CalendarCheck2, Flame, X } from 'lucide-react'
import { fetchHabitHistoryApi } from '../api/api.js'

/**
 * Displays completion logs retrieved from GET /api/habits/<id>/history in SQLite.
 */
function HabitHistoryModal({ habit, onClose }) {
  const [history, setHistory] = useState([])
  const [totalCompletions, setTotalCompletions] = useState(0)
  const [streakDays, setStreakDays] = useState(habit.streakDays || 0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    fetchHabitHistoryApi(habit.id)
      .then((data) => {
        if (cancelled) return
        setHistory(Array.isArray(data.history) ? data.history : [])
        setTotalCompletions(data.totalCompletions || 0)
        setStreakDays(data.streakDays || 0)
        setError('')
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Unable to load habit completion history.')
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [habit.id])

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-history-title"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 id="habit-history-title" className="modal-title">
              {habit.name} — History
            </h3>
            <p className="modal-subtitle">
              Completion log records stored in SQLite (habit_logs)
            </p>
          </div>

          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close habit history"
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        {isLoading ? (
          <div className="empty-state">
            <p>Loading completion history from database...</p>
          </div>
        ) : error ? (
          <div className="feedback-banner banner-error" role="alert">
            <span>{error}</span>
          </div>
        ) : (
          <div className="history-body">
            <div className="history-summary-row">
              <span className="habit-streak-pill">
                <Flame size={13} strokeWidth={1.5} />
                <span>{streakDays} day current streak</span>
              </span>
              <span className="count-meta">
                {totalCompletions} total{' '}
                {totalCompletions === 1 ? 'day' : 'days'}
              </span>
            </div>

            {history.length === 0 ? (
              <div className="empty-state">
                <p>No check-ins recorded for this habit yet.</p>
              </div>
            ) : (
              <ul className="history-list">
                {history.map((entry) => (
                  <li key={entry.id} className="history-item">
                    <span className="history-date">
                      <CalendarCheck2 size={14} strokeWidth={1.5} />
                      <span>{entry.completionDate}</span>
                    </span>
                    <span className="habit-status done">Completed</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export default HabitHistoryModal
