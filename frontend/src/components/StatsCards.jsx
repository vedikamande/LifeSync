/**
 * Displays dynamic summary figures computed from live SQLite Tasks & Habits and Goals state.
 */
function StatsCards({
  totalTasks,
  completedTasks,
  pendingTasks,
  activeGoals,
  totalHabits = 0,
  completedHabitsToday = 0,
  pendingHabitsToday = 0,
  weeklyHabitPercentage = 0,
}) {
  const cards = [
    {
      label: 'Total tasks',
      value: totalTasks,
      hint: 'Saved in SQLite',
    },
    {
      label: 'Completed tasks',
      value: completedTasks,
      hint: 'Checked off',
    },
    {
      label: 'Pending tasks',
      value: pendingTasks,
      hint: 'Remaining',
    },
    {
      label: 'Active goals',
      value: activeGoals,
      hint: 'Saved in SQLite',
    },
    {
      label: 'Total habits',
      value: totalHabits,
      hint: 'Saved in SQLite',
    },
    {
      label: 'Habits completed today',
      value: completedHabitsToday,
      hint: 'Checked in today',
    },
    {
      label: 'Habits pending today',
      value: pendingHabitsToday,
      hint: 'Remaining today',
    },
    {
      label: 'Overall weekly progress',
      value: `${weeklyHabitPercentage}%`,
      hint: 'Mon–Sun habit rate',
    },
  ]

  return (
    <section className="stats-grid" aria-label="Dashboard statistics">
      {cards.map((card) => (
        <article key={card.label} className="stat-card">
          <span className="stat-label">{card.label}</span>
          <div className="stat-value">{card.value}</div>
          <div className="stat-hint">{card.hint}</div>
        </article>
      ))}
    </section>
  )
}

export default StatsCards
