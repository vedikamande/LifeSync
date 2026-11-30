import { useState } from 'react'
import { Calendar, Plus } from 'lucide-react'
import { getTodayDateString } from '../utils/goalUtils.js'
import {
  HABIT_CATEGORIES,
  getWeeklyHabitProgress,
} from '../utils/habitUtils.js'
import ConfirmModal from './ConfirmModal.jsx'
import HabitCard from './HabitCard.jsx'
import HabitHistoryModal from './HabitHistoryModal.jsx'
import HabitModal from './HabitModal.jsx'
import HabitStats from './HabitStats.jsx'

/**
 * Full Habit Tracker module connected to Flask + SQLite via props from HomePage.
 * Supports CRUD, duplicate-safe daily check-ins, streaks, Monday-Sunday progress, and history view.
 */
function HabitTracker({
  habits,
  isLoading = false,
  error = '',
  successMessage = '',
  pendingHabitIds = [],
  onRetry,
  onDismissError,
  onDismissSuccess,
  onAddHabit,
  onEditHabit,
  onDeleteHabit,
  onCompleteHabitForDate,
}) {
  const todayKey = getTodayDateString()
  const [selectedDate, setSelectedDate] = useState(todayKey)
  const [categoryFilter, setCategoryFilter] = useState('All')

  const [isHabitModalOpen, setIsHabitModalOpen] = useState(false)
  const [editingHabit, setEditingHabit] = useState(null)
  const [isSubmittingHabit, setIsSubmittingHabit] = useState(false)
  const [modalError, setModalError] = useState('')

  const [historyHabit, setHistoryHabit] = useState(null)

  const [habitPendingDelete, setHabitPendingDelete] = useState(null)
  const [isDeletingHabit, setIsDeletingHabit] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const weeklyProgress = getWeeklyHabitProgress(habits, todayKey)

  const filteredHabits =
    categoryFilter === 'All'
      ? habits
      : habits.filter((habit) => habit.category === categoryFilter)

  function openAddModal() {
    setEditingHabit(null)
    setModalError('')
    setIsHabitModalOpen(true)
  }

  function openEditModal(habit) {
    setEditingHabit(habit)
    setModalError('')
    setIsHabitModalOpen(true)
  }

  function closeHabitModal() {
    if (isSubmittingHabit) return
    setIsHabitModalOpen(false)
    setEditingHabit(null)
    setModalError('')
  }

  async function handleSaveHabit(formData) {
    if (isSubmittingHabit) return

    setIsSubmittingHabit(true)
    setModalError('')
    try {
      const result = editingHabit
        ? await onEditHabit(editingHabit.id, formData)
        : await onAddHabit(formData)

      if (result && result.ok === false) {
        setModalError(result.error || 'Could not save habit. Please try again.')
        return
      }

      setIsHabitModalOpen(false)
      setEditingHabit(null)
    } finally {
      setIsSubmittingHabit(false)
    }
  }

  function closeDeleteModal() {
    if (isDeletingHabit) return
    setHabitPendingDelete(null)
    setDeleteError('')
  }

  async function handleConfirmDelete() {
    if (!habitPendingDelete || isDeletingHabit) return

    setIsDeletingHabit(true)
    setDeleteError('')
    try {
      const result = await onDeleteHabit(habitPendingDelete.id)
      if (result && result.ok === false) {
        setDeleteError(
          result.error || 'Could not delete habit. Please try again.',
        )
        return
      }
      setHabitPendingDelete(null)
    } finally {
      setIsDeletingHabit(false)
    }
  }

  return (
    <section className="dashboard-card" aria-label="Habit Tracker">
      <div className="card-header">
        <div>
          <h2 className="card-title">Habit tracker</h2>
          <p className="card-subtitle">
            Synced with Flask &amp; SQLite — daily check-ins, streaks, and
            weekly progress
          </p>
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={openAddModal}
          disabled={isLoading || isSubmittingHabit}
        >
          <Plus size={16} strokeWidth={1.5} />
          <span>Add habit</span>
        </button>
      </div>

      {isLoading && (
        <div className="feedback-banner banner-loading task-banner" role="status">
          <span>Loading habits from Flask database...</span>
        </div>
      )}

      {error && (
        <div className="feedback-banner banner-error task-banner" role="alert">
          <span>{error}</span>
          <div className="banner-actions">
            {onRetry && (
              <button
                type="button"
                className="banner-btn"
                onClick={onRetry}
                disabled={isLoading}
              >
                Retry
              </button>
            )}
            {onDismissError && (
              <button
                type="button"
                className="banner-btn"
                onClick={onDismissError}
              >
                Dismiss
              </button>
            )}
          </div>
        </div>
      )}

      {successMessage && (
        <div className="feedback-banner banner-success task-banner" role="status">
          <span>{successMessage}</span>
          {onDismissSuccess && (
            <button
              type="button"
              className="banner-btn"
              onClick={onDismissSuccess}
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      <HabitStats habits={habits} selectedDate={selectedDate} />

      <div className="weekly-progress-panel" aria-label="Weekly habit progress">
        <div className="weekly-progress-top">
          <span className="weekly-progress-title">
            Current week progress ({weeklyProgress.completedCount}/
            {weeklyProgress.totalPossible} check-ins)
          </span>
          <span className="weekly-progress-meta">
            {weeklyProgress.percentage}%
          </span>
        </div>

        <div
          className="progress-track"
          role="progressbar"
          aria-valuenow={weeklyProgress.percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Weekly habit completion percentage"
        >
          <div
            className={`progress-fill ${
              weeklyProgress.percentage === 100 ? 'progress-complete' : ''
            }`}
            style={{ width: `${weeklyProgress.percentage}%` }}
          />
        </div>
      </div>

      <div className="habit-date-bar">
        <div className="habit-date-picker-wrap">
          <Calendar size={16} strokeWidth={1.5} aria-hidden="true" />
          <label htmlFor="habit-tracking-date" className="habit-date-label">
            Tracking date
          </label>
          <input
            id="habit-tracking-date"
            type="date"
            className="habit-date-input"
            value={selectedDate}
            max={todayKey}
            onChange={(event) => {
              if (event.target.value) setSelectedDate(event.target.value)
            }}
          />
          {selectedDate !== todayKey && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setSelectedDate(todayKey)}
            >
              Today
            </button>
          )}
        </div>

        <select
          className="priority-select"
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
          aria-label="Filter habits by category"
        >
          <option value="All">All categories</option>
          {HABIT_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>

      {isLoading && habits.length === 0 ? (
        <div className="empty-state">
          <p>Fetching your habits...</p>
        </div>
      ) : habits.length === 0 ? (
        <div className="empty-state">
          <p>
            {error
              ? 'Unable to load habits right now. Check the Flask server and click Retry.'
              : 'No habits yet. Use Add habit to start tracking a daily routine.'}
          </p>
        </div>
      ) : filteredHabits.length === 0 ? (
        <div className="empty-state">
          <p>No habits found in the {categoryFilter} category.</p>
          <button
            type="button"
            className="btn-link"
            onClick={() => setCategoryFilter('All')}
          >
            Show all habits
          </button>
        </div>
      ) : (
        <ul className="habit-list">
          {filteredHabits.map((habit) => (
            <HabitCard
              key={habit.id}
              habit={habit}
              selectedDate={selectedDate}
              weekDates={weeklyProgress.weekDates}
              isBusy={pendingHabitIds.includes(habit.id)}
              onCompleteForDate={onCompleteHabitForDate}
              onViewHistory={setHistoryHabit}
              onEdit={openEditModal}
              onRequestDelete={(item) => {
                setDeleteError('')
                setHabitPendingDelete(item)
              }}
            />
          ))}
        </ul>
      )}

      {isHabitModalOpen && (
        <HabitModal
          key={editingHabit ? editingHabit.id : 'new-habit'}
          initialHabit={editingHabit}
          isSubmitting={isSubmittingHabit}
          submitError={modalError}
          onSave={handleSaveHabit}
          onClose={closeHabitModal}
        />
      )}

      {historyHabit && (
        <HabitHistoryModal
          habit={historyHabit}
          onClose={() => setHistoryHabit(null)}
        />
      )}

      {habitPendingDelete && (
        <ConfirmModal
          title="Delete habit"
          message={`Delete "${habitPendingDelete.name}"? Its streak history will be removed.`}
          confirmLabel={isDeletingHabit ? 'Deleting...' : 'Delete habit'}
          isConfirming={isDeletingHabit}
          error={deleteError}
          onConfirm={handleConfirmDelete}
          onCancel={closeDeleteModal}
        />
      )}
    </section>
  )
}

export default HabitTracker
