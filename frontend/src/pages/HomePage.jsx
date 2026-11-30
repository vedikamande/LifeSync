import { useEffect, useState } from 'react'
import {
  completeHabitApi,
  createGoalApi,
  createHabitApi,
  createTaskApi,
  deleteGoalApi,
  deleteHabitApi,
  deleteTaskApi,
  fetchGoalsApi,
  fetchHabitsApi,
  fetchTasksApi,
  updateGoalApi,
  updateHabitApi,
  updateTaskApi,
} from '../api/api.js'
import CalendarSection from '../components/CalendarSection.jsx'
import GoalsSection from '../components/GoalsSection.jsx'
import HabitTracker from '../components/HabitTracker.jsx'
import RecentActivities from '../components/RecentActivities.jsx'
import ReportsSection from '../components/ReportsSection.jsx'
import SettingsPanel from '../components/SettingsPanel.jsx'
import StatsCards from '../components/StatsCards.jsx'
import TodayTasks from '../components/TodayTasks.jsx'
import {
  INITIAL_ACTIVITIES,
  INITIAL_EVENTS,
} from '../data/sampleData.js'
import {
  createActivityRecord,
  loadActivitiesFromStorage,
  saveActivitiesToStorage,
} from '../utils/activityUtils.js'
import {
  loadEventsFromStorage,
  normalizeEvent,
  saveEventsToStorage,
} from '../utils/calendarUtils.js'
import {
  clampProgress,
  getGoalSummary,
  getTodayDateString,
  normalizeGoal,
} from '../utils/goalUtils.js'
import {
  getHabitDashboardSummary,
  getWeeklyHabitProgress,
  normalizeHabit,
} from '../utils/habitUtils.js'

const OVERVIEW_ACTIVITY_LIMIT = 6

/**
 * Main dashboard workspace.
 * - Task Manager, Habit Tracker & Goal Management: synced with Python Flask + SQLite via src/api/api.js.
 * - Calendar Events and Activities: kept on browser localStorage until their integration phase.
 */
function HomePage({ activeSection }) {
  // Tasks state (Flask + SQLite source of truth)
  const [tasks, setTasks] = useState([])
  const [isTasksLoading, setIsTasksLoading] = useState(true)
  const [tasksError, setTasksError] = useState('')
  const [taskSuccessMessage, setTaskSuccessMessage] = useState('')
  const [pendingTaskIds, setPendingTaskIds] = useState([])

  // Habits state (Flask + SQLite source of truth)
  const [habits, setHabits] = useState([])
  const [isHabitsLoading, setIsHabitsLoading] = useState(true)
  const [habitsError, setHabitsError] = useState('')
  const [habitSuccessMessage, setHabitSuccessMessage] = useState('')
  const [pendingHabitIds, setPendingHabitIds] = useState([])

  // Goals state (Flask + SQLite source of truth; no localStorage writes or auto-deletion)
  const [goals, setGoals] = useState([])
  const [isGoalsLoading, setIsGoalsLoading] = useState(true)
  const [goalsError, setGoalsError] = useState('')
  const [goalSuccessMessage, setGoalSuccessMessage] = useState('')
  const [pendingGoalIds, setPendingGoalIds] = useState([])

  // Calendar Events and Activities stay on browser localStorage until Calendar integration.
  const [events, setEvents] = useState(() =>
    loadEventsFromStorage(INITIAL_EVENTS),
  )
  const [activities, setActivities] = useState(() =>
    loadActivitiesFromStorage(INITIAL_ACTIVITIES),
  )

  // Fetch all saved tasks from GET /api/tasks when the dashboard loads.
  useEffect(() => {
    let cancelled = false

    fetchTasksApi()
      .then((data) => {
        if (!cancelled) {
          setTasks(Array.isArray(data?.tasks) ? data.tasks : [])
          setTasksError('')
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setTasksError(
            err.message || 'Failed to load tasks from the Flask backend.',
          )
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsTasksLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  // Fetch all saved habits and logs from GET /api/habits when the dashboard loads.
  useEffect(() => {
    let cancelled = false

    fetchHabitsApi()
      .then((data) => {
        if (!cancelled) {
          const list = Array.isArray(data?.habits) ? data.habits : []
          setHabits(list.map((habit) => normalizeHabit(habit)))
          setHabitsError('')
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setHabitsError(
            err.message || 'Failed to load habits from the Flask backend.',
          )
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsHabitsLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  // Fetch all saved goals from GET /api/goals when the dashboard loads.
  useEffect(() => {
    let cancelled = false

    fetchGoalsApi()
      .then((data) => {
        if (!cancelled) {
          const list = Array.isArray(data?.goals) ? data.goals : []
          setGoals(list.map((goal) => normalizeGoal(goal)))
          setGoalsError('')
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setGoalsError(
            err.message || 'Failed to load goals from the Flask backend.',
          )
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsGoalsLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  // Auto-hide success banners after 3 seconds.
  useEffect(() => {
    if (!taskSuccessMessage) return undefined
    const timer = setTimeout(() => setTaskSuccessMessage(''), 3000)
    return () => clearTimeout(timer)
  }, [taskSuccessMessage])

  useEffect(() => {
    if (!habitSuccessMessage) return undefined
    const timer = setTimeout(() => setHabitSuccessMessage(''), 3000)
    return () => clearTimeout(timer)
  }, [habitSuccessMessage])

  useEffect(() => {
    if (!goalSuccessMessage) return undefined
    const timer = setTimeout(() => setGoalSuccessMessage(''), 3000)
    return () => clearTimeout(timer)
  }, [goalSuccessMessage])

  useEffect(() => {
    saveEventsToStorage(events)
  }, [events])

  useEffect(() => {
    saveActivitiesToStorage(activities)
  }, [activities])

  function pushActivity(type, title, description) {
    const newEntry = createActivityRecord({ type, title, description })
    setActivities((prev) => [newEntry, ...prev])
  }

  /* Busy & Feedback Helpers */
  function markTaskBusy(taskId) {
    setPendingTaskIds((prev) =>
      prev.includes(taskId) ? prev : [...prev, taskId],
    )
  }

  function clearTaskBusy(taskId) {
    setPendingTaskIds((prev) => prev.filter((id) => id !== taskId))
  }

  function showTaskSuccess(message) {
    setTasksError('')
    setTaskSuccessMessage(message)
  }

  function markHabitBusy(habitId) {
    setPendingHabitIds((prev) =>
      prev.includes(habitId) ? prev : [...prev, habitId],
    )
  }

  function clearHabitBusy(habitId) {
    setPendingHabitIds((prev) => prev.filter((id) => id !== habitId))
  }

  function showHabitSuccess(message) {
    setHabitsError('')
    setHabitSuccessMessage(message)
  }

  function markGoalBusy(goalId) {
    setPendingGoalIds((prev) =>
      prev.includes(goalId) ? prev : [...prev, goalId],
    )
  }

  function clearGoalBusy(goalId) {
    setPendingGoalIds((prev) => prev.filter((id) => id !== goalId))
  }

  function showGoalSuccess(message) {
    setGoalsError('')
    setGoalSuccessMessage(message)
  }

  /* Task Handlers (Flask + SQLite) */
  async function handleRetryLoadTasks() {
    setIsTasksLoading(true)
    setTasksError('')
    try {
      const data = await fetchTasksApi()
      setTasks(Array.isArray(data?.tasks) ? data.tasks : [])
    } catch (err) {
      setTasksError(
        err.message || 'Failed to load tasks from the Flask backend.',
      )
    } finally {
      setIsTasksLoading(false)
    }
  }

  async function handleAddTask(taskData) {
    try {
      const data = await createTaskApi(taskData)
      const createdTask = data.task
      setTasks((prev) => [createdTask, ...prev])
      pushActivity(
        'task',
        'Task created',
        `Added "${createdTask.title}" (${createdTask.priority} priority)`,
      )
      showTaskSuccess('Task saved to SQLite.')
      return { ok: true }
    } catch (err) {
      const message = err.message || 'Could not save task to the server.'
      setTasksError(message)
      return { ok: false, error: message }
    }
  }

  async function handleEditTask(taskId, updatedFields) {
    if (pendingTaskIds.includes(taskId)) {
      return { ok: false, error: 'Task update is already in progress.' }
    }

    markTaskBusy(taskId)
    try {
      const data = await updateTaskApi(taskId, updatedFields)
      const updatedTask = data.task
      setTasks((prev) =>
        prev.map((task) => (task.id === taskId ? updatedTask : task)),
      )
      showTaskSuccess('Task updated.')
      return { ok: true }
    } catch (err) {
      const message = err.message || 'Could not update task.'
      setTasksError(message)
      return { ok: false, error: message }
    } finally {
      clearTaskBusy(taskId)
    }
  }

  async function handleToggleTask(taskId) {
    if (pendingTaskIds.includes(taskId)) return

    const target = tasks.find((task) => task.id === taskId)
    if (!target) return

    const nextCompleted = !target.completed
    markTaskBusy(taskId)
    try {
      const data = await updateTaskApi(taskId, { completed: nextCompleted })
      const updatedTask = data.task
      setTasks((prev) =>
        prev.map((task) => (task.id === taskId ? updatedTask : task)),
      )

      if (nextCompleted) {
        pushActivity(
          'task',
          'Task completed',
          `Completed "${updatedTask.title}"`,
        )
      }
      showTaskSuccess(
        nextCompleted ? 'Task marked completed.' : 'Task marked pending.',
      )
    } catch (err) {
      setTasksError(err.message || 'Could not update task status.')
    } finally {
      clearTaskBusy(taskId)
    }
  }

  async function handleDeleteTask(taskId) {
    if (pendingTaskIds.includes(taskId)) {
      return { ok: false, error: 'Delete is already in progress.' }
    }

    const target = tasks.find((task) => task.id === taskId)
    markTaskBusy(taskId)
    try {
      await deleteTaskApi(taskId)
      setTasks((prev) => prev.filter((task) => task.id !== taskId))

      if (target) {
        pushActivity('task', 'Task deleted', `Removed "${target.title}"`)
      }
      showTaskSuccess('Task deleted.')
      return { ok: true }
    } catch (err) {
      const message = err.message || 'Could not delete task.'
      setTasksError(message)
      return { ok: false, error: message }
    } finally {
      clearTaskBusy(taskId)
    }
  }

  /* Habit Handlers (Flask + SQLite) */
  async function handleRetryLoadHabits() {
    setIsHabitsLoading(true)
    setHabitsError('')
    try {
      const data = await fetchHabitsApi()
      const list = Array.isArray(data?.habits) ? data.habits : []
      setHabits(list.map((habit) => normalizeHabit(habit)))
    } catch (err) {
      setHabitsError(
        err.message || 'Failed to load habits from the Flask backend.',
      )
    } finally {
      setIsHabitsLoading(false)
    }
  }

  async function handleAddHabit(habitData) {
    try {
      const data = await createHabitApi(habitData)
      const createdHabit = normalizeHabit(data.habit)
      setHabits((prev) => [createdHabit, ...prev])
      pushActivity(
        'habit',
        'Habit created',
        `Added "${createdHabit.name}" (${createdHabit.category})`,
      )
      showHabitSuccess('Habit saved to SQLite.')
      return { ok: true }
    } catch (err) {
      const message = err.message || 'Could not save habit to the server.'
      setHabitsError(message)
      return { ok: false, error: message }
    }
  }

  async function handleEditHabit(habitId, updatedFields) {
    if (pendingHabitIds.includes(habitId)) {
      return { ok: false, error: 'Habit update is already in progress.' }
    }

    markHabitBusy(habitId)
    try {
      const data = await updateHabitApi(habitId, updatedFields)
      const updatedHabit = normalizeHabit(data.habit)
      setHabits((prev) =>
        prev.map((habit) => (habit.id === habitId ? updatedHabit : habit)),
      )
      pushActivity('habit', 'Habit updated', `Updated "${updatedHabit.name}"`)
      showHabitSuccess('Habit updated.')
      return { ok: true }
    } catch (err) {
      const message = err.message || 'Could not update habit.'
      setHabitsError(message)
      return { ok: false, error: message }
    } finally {
      clearHabitBusy(habitId)
    }
  }

  async function handleDeleteHabit(habitId) {
    if (pendingHabitIds.includes(habitId)) {
      return { ok: false, error: 'Delete is already in progress.' }
    }

    const target = habits.find((habit) => habit.id === habitId)
    markHabitBusy(habitId)
    try {
      await deleteHabitApi(habitId)
      setHabits((prev) => prev.filter((habit) => habit.id !== habitId))

      if (target) {
        pushActivity('habit', 'Habit deleted', `Removed "${target.name}"`)
      }
      showHabitSuccess('Habit deleted.')
      return { ok: true }
    } catch (err) {
      const message = err.message || 'Could not delete habit.'
      setHabitsError(message)
      return { ok: false, error: message }
    } finally {
      clearHabitBusy(habitId)
    }
  }

  async function handleCompleteHabitForDate(habitId, dateKey) {
    if (pendingHabitIds.includes(habitId)) return

    markHabitBusy(habitId)
    try {
      const data = await completeHabitApi(habitId, dateKey)
      const updatedHabit = normalizeHabit(data.habit)
      setHabits((prev) =>
        prev.map((habit) => (habit.id === habitId ? updatedHabit : habit)),
      )
      pushActivity(
        'habit',
        'Habit completed',
        `Checked off "${updatedHabit.name}" on ${dateKey} (${updatedHabit.streakDays} day streak)`,
      )
      showHabitSuccess(`Checked in "${updatedHabit.name}" for ${dateKey}.`)
    } catch (err) {
      setHabitsError(err.message || 'Could not mark habit completed.')
    } finally {
      clearHabitBusy(habitId)
    }
  }

  /* Goal Handlers (Flask + SQLite) */
  async function handleRetryLoadGoals() {
    setIsGoalsLoading(true)
    setGoalsError('')
    try {
      const data = await fetchGoalsApi()
      const list = Array.isArray(data?.goals) ? data.goals : []
      setGoals(list.map((goal) => normalizeGoal(goal)))
    } catch (err) {
      setGoalsError(
        err.message || 'Failed to load goals from the Flask backend.',
      )
    } finally {
      setIsGoalsLoading(false)
    }
  }

  // POST /api/goals -> save a new goal in SQLite and prepend returned record.
  async function handleAddGoal(goalData) {
    try {
      const data = await createGoalApi({
        ...goalData,
        progress: clampProgress(goalData.progress),
      })
      const createdGoal = normalizeGoal(data.goal)
      setGoals((prev) => [createdGoal, ...prev])
      pushActivity(
        'goal',
        'Goal created',
        `Created "${createdGoal.title}" (${createdGoal.category})`,
      )
      showGoalSuccess('Goal saved to SQLite.')
      return { ok: true }
    } catch (err) {
      const message = err.message || 'Could not save goal to the server.'
      setGoalsError(message)
      return { ok: false, error: message }
    }
  }

  // PUT /api/goals/<id> -> update goal information and refresh status in SQLite.
  async function handleEditGoal(goalId, updatedFields) {
    if (pendingGoalIds.includes(goalId)) {
      return { ok: false, error: 'Goal update is already in progress.' }
    }

    const target = goals.find((goal) => goal.id === goalId)
    markGoalBusy(goalId)
    try {
      const payload = {
        ...updatedFields,
        ...(updatedFields.progress !== undefined
          ? { progress: clampProgress(updatedFields.progress) }
          : {}),
      }
      const data = await updateGoalApi(goalId, payload)
      const updatedGoal = normalizeGoal(data.goal)
      setGoals((prev) =>
        prev.map((goal) => (goal.id === goalId ? updatedGoal : goal)),
      )

      if (target && updatedGoal.progress !== target.progress) {
        pushActivity(
          'goal',
          updatedGoal.status === 'Completed'
            ? 'Goal completed'
            : 'Goal progress updated',
          `"${updatedGoal.title}" moved from ${target.progress}% to ${updatedGoal.progress}%`,
        )
      }
      showGoalSuccess('Goal updated.')
      return { ok: true }
    } catch (err) {
      const message = err.message || 'Could not update goal.'
      setGoalsError(message)
      return { ok: false, error: message }
    } finally {
      clearGoalBusy(goalId)
    }
  }

  // DELETE /api/goals/<id> -> remove goal from SQLite.
  async function handleDeleteGoal(goalId) {
    if (pendingGoalIds.includes(goalId)) {
      return { ok: false, error: 'Delete is already in progress.' }
    }

    const target = goals.find((goal) => goal.id === goalId)
    markGoalBusy(goalId)
    try {
      await deleteGoalApi(goalId)
      setGoals((prev) => prev.filter((goal) => goal.id !== goalId))

      if (target) {
        pushActivity('goal', 'Goal deleted', `Removed "${target.title}"`)
      }
      showGoalSuccess('Goal deleted.')
      return { ok: true }
    } catch (err) {
      const message = err.message || 'Could not delete goal.'
      setGoalsError(message)
      return { ok: false, error: message }
    } finally {
      clearGoalBusy(goalId)
    }
  }

  // PUT /api/goals/<id> -> persist clamped progress (0-100) and auto-complete at 100%.
  async function handleSetGoalProgress(goalId, rawProgress) {
    if (pendingGoalIds.includes(goalId)) return

    const target = goals.find((goal) => goal.id === goalId)
    if (!target) return

    const nextProgress = clampProgress(rawProgress)
    if (nextProgress === target.progress) return

    markGoalBusy(goalId)
    try {
      const data = await updateGoalApi(goalId, { progress: nextProgress })
      const updatedGoal = normalizeGoal(data.goal)
      setGoals((prev) =>
        prev.map((goal) => (goal.id === goalId ? updatedGoal : goal)),
      )

      pushActivity(
        'goal',
        updatedGoal.status === 'Completed'
          ? 'Goal completed'
          : 'Goal progress updated',
        `"${updatedGoal.title}" moved from ${target.progress}% to ${updatedGoal.progress}%`,
      )
      showGoalSuccess(
        updatedGoal.progress === 100
          ? `Goal "${updatedGoal.title}" marked Completed!`
          : `Progress updated to ${updatedGoal.progress}%.`,
      )
    } catch (err) {
      setGoalsError(err.message || 'Could not update goal progress.')
    } finally {
      clearGoalBusy(goalId)
    }
  }

  /* Calendar Event Handlers (localStorage - unchanged) */
  function handleAddEvent(eventData) {
    const newEvent = normalizeEvent({
      id: Date.now(),
      ...eventData,
    })
    setEvents((prev) => [newEvent, ...prev])
    pushActivity(
      'event',
      'Event scheduled',
      `Added "${newEvent.title}" on ${newEvent.date}`,
    )
  }

  function handleEditEvent(eventId, updatedFields) {
    const target = events.find((event) => event.id === eventId)
    if (!target) return

    const updatedEvent = normalizeEvent({ ...target, ...updatedFields })
    setEvents((prev) =>
      prev.map((event) => (event.id === eventId ? updatedEvent : event)),
    )
    pushActivity(
      'event',
      'Event updated',
      `Updated "${updatedEvent.title}" (${updatedEvent.date})`,
    )
  }

  function handleDeleteEvent(eventId) {
    const target = events.find((event) => event.id === eventId)
    setEvents((prev) => prev.filter((event) => event.id !== eventId))

    if (target) {
      pushActivity('event', 'Event deleted', `Removed "${target.title}"`)
    }
  }

  // Real statistics calculated directly from SQLite Tasks, Habits, and Goals state.
  const todayKey = getTodayDateString()
  const totalTasks = tasks.length
  const completedTasks = tasks.filter((task) => task.completed).length
  const pendingTasks = totalTasks - completedTasks

  const goalSummary = getGoalSummary(goals, todayKey)
  const habitSummary = getHabitDashboardSummary(habits, todayKey)
  const habitWeeklyProgress = getWeeklyHabitProgress(habits, todayKey)

  return (
    <main className="dashboard-content">
      {activeSection !== 'settings' &&
        activeSection !== 'reports' &&
        activeSection !== 'calendar' && (
          <StatsCards
            totalTasks={totalTasks}
            completedTasks={completedTasks}
            pendingTasks={pendingTasks}
            activeGoals={goalSummary.active}
            totalHabits={habitSummary.total}
            completedHabitsToday={habitSummary.completedToday}
            pendingHabitsToday={habitSummary.pending}
            weeklyHabitPercentage={habitWeeklyProgress.percentage}
          />
        )}

      {activeSection === 'overview' && (
        <div className="dashboard-grid">
          <div className="grid-column">
            <TodayTasks
              tasks={tasks}
              isLoading={isTasksLoading}
              error={tasksError}
              successMessage={taskSuccessMessage}
              pendingTaskIds={pendingTaskIds}
              onRetry={handleRetryLoadTasks}
              onDismissError={() => setTasksError('')}
              onDismissSuccess={() => setTaskSuccessMessage('')}
              onAddTask={handleAddTask}
              onEditTask={handleEditTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
            />
            <GoalsSection
              goals={goals}
              isLoading={isGoalsLoading}
              error={goalsError}
              successMessage={goalSuccessMessage}
              pendingGoalIds={pendingGoalIds}
              onRetry={handleRetryLoadGoals}
              onDismissError={() => setGoalsError('')}
              onDismissSuccess={() => setGoalSuccessMessage('')}
              onAddGoal={handleAddGoal}
              onEditGoal={handleEditGoal}
              onDeleteGoal={handleDeleteGoal}
              onSetGoalProgress={handleSetGoalProgress}
            />
          </div>

          <div className="grid-column">
            <HabitTracker
              habits={habits}
              isLoading={isHabitsLoading}
              error={habitsError}
              successMessage={habitSuccessMessage}
              pendingHabitIds={pendingHabitIds}
              onRetry={handleRetryLoadHabits}
              onDismissError={() => setHabitsError('')}
              onDismissSuccess={() => setHabitSuccessMessage('')}
              onAddHabit={handleAddHabit}
              onEditHabit={handleEditHabit}
              onDeleteHabit={handleDeleteHabit}
              onCompleteHabitForDate={handleCompleteHabitForDate}
            />
            <RecentActivities
              activities={activities}
              maxItems={OVERVIEW_ACTIVITY_LIMIT}
            />
          </div>
        </div>
      )}

      {activeSection === 'tasks' && (
        <TodayTasks
          tasks={tasks}
          isLoading={isTasksLoading}
          error={tasksError}
          successMessage={taskSuccessMessage}
          pendingTaskIds={pendingTaskIds}
          onRetry={handleRetryLoadTasks}
          onDismissError={() => setTasksError('')}
          onDismissSuccess={() => setTaskSuccessMessage('')}
          onAddTask={handleAddTask}
          onEditTask={handleEditTask}
          onToggleTask={handleToggleTask}
          onDeleteTask={handleDeleteTask}
        />
      )}

      {activeSection === 'habits' && (
        <HabitTracker
          habits={habits}
          isLoading={isHabitsLoading}
          error={habitsError}
          successMessage={habitSuccessMessage}
          pendingHabitIds={pendingHabitIds}
          onRetry={handleRetryLoadHabits}
          onDismissError={() => setHabitsError('')}
          onDismissSuccess={() => setHabitSuccessMessage('')}
          onAddHabit={handleAddHabit}
          onEditHabit={handleEditHabit}
          onDeleteHabit={handleDeleteHabit}
          onCompleteHabitForDate={handleCompleteHabitForDate}
        />
      )}

      {activeSection === 'goals' && (
        <GoalsSection
          goals={goals}
          isLoading={isGoalsLoading}
          error={goalsError}
          successMessage={goalSuccessMessage}
          pendingGoalIds={pendingGoalIds}
          onRetry={handleRetryLoadGoals}
          onDismissError={() => setGoalsError('')}
          onDismissSuccess={() => setGoalSuccessMessage('')}
          onAddGoal={handleAddGoal}
          onEditGoal={handleEditGoal}
          onDeleteGoal={handleDeleteGoal}
          onSetGoalProgress={handleSetGoalProgress}
        />
      )}

      {activeSection === 'calendar' && (
        <CalendarSection
          events={events}
          tasks={tasks}
          habits={habits}
          goals={goals}
          onAddEvent={handleAddEvent}
          onEditEvent={handleEditEvent}
          onDeleteEvent={handleDeleteEvent}
        />
      )}

      {activeSection === 'activities' && (
        <RecentActivities activities={activities} />
      )}

      {activeSection === 'reports' && (
        <ReportsSection
          tasks={tasks}
          habits={habits}
          goals={goals}
          activities={activities}
        />
      )}

      {activeSection === 'settings' && <SettingsPanel />}
    </main>
  )
}

export default HomePage
