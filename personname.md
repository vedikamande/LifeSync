# LifeSync – Personal Life Management Dashboard Documentation

## Overview
**LifeSync** is a full-stack personal productivity dashboard built with **React.js + Vite** on the frontend and **Python Flask + SQLite** on the backend.

This document reflects **Phase 9 Part 3: Habit Tracker Integration** (alongside the already-integrated **Task Manager**), where both **Tasks** and **Habits** communicate with Flask REST APIs backed by `backend/data/lifesync.db`, while **Goal Management** and **Calendar** continue using browser `localStorage` without modification.

---

## Habit Tracker Integration Changes

### 1. Frontend Files Created & Modified
- `frontend/src/api/api.js` (reused): Provides `fetchHabitsApi`, `createHabitApi`, `updateHabitApi`, `deleteHabitApi`, `completeHabitApi`, `fetchHabitHistoryApi`, and `fetchHabitStatusApi` targeting `http://127.0.0.1:5000`.
- `frontend/src/pages/HomePage.jsx`:
  - Fetches habits and `habit_logs` from `GET /api/habits` on initial load and normalizes them with `normalizeHabit`.
  - Connects `handleAddHabit` (`POST /api/habits`), `handleEditHabit` (`PUT /api/habits/<id>`), `handleDeleteHabit` (`DELETE /api/habits/<id>`), and `handleCompleteHabitForDate` (`POST /api/habits/<id>/complete`).
  - Tracks loading (`isHabitsLoading`), error (`habitsError`), success (`habitSuccessMessage`), and `pendingHabitIds` to prevent duplicate requests.
  - Preserves existing `localStorage` keys untouched (no writes to `lifesync_habits`, no automatic `localStorage` deletion).
  - Keeps **Task Manager** on Flask + SQLite and **Goals** / **Calendar Events** on `localStorage` untouched.
- `frontend/src/components/HabitTracker.jsx`: Displays loading, API error (with **Retry** and **Dismiss**), and success banners; awaits async save/delete calls before closing modals; displays Monday–Sunday weekly progress bar and integrates `HabitHistoryModal`.
- `frontend/src/components/HabitModal.jsx`: Supports `isSubmitting` and `submitError` props to disable controls during save and block duplicate form submission.
- `frontend/src/components/HabitCard.jsx`: Displays current streak (`streakDays`), total completed days (`completedDates.length`), Monday–Sunday check-in strip, busy-state button locks (`isBusy`), and History modal button.
- `frontend/src/components/HabitHistoryModal.jsx` & `frontend/src/styles/habits.css`: Queries `GET /api/habits/<id>/history` from Flask to display SQLite `habit_logs` completion history, total completions, and streak count.
- `frontend/src/components/StatsCards.jsx`: Displays live SQLite dashboard counts for both Tasks and Habits (`Total habits`, `Habits completed today`, `Habits pending today`, `Overall weekly progress`).
- `frontend/src/components/SettingsPanel.jsx`: Updated workspace settings copy to reflect Task and Habit Flask + SQLite connections.

---

## Architecture & Sequence Diagrams

### Tasks + Habits Full-Stack Architecture
```mermaid
flowchart LR
    TasksUI["TodayTasks.jsx"] --> Home["HomePage.jsx"]
    HabitsUI["HabitTracker.jsx / HabitHistoryModal.jsx"] --> Home
    Home -->|"src/api/api.js (Fetch JSON)"| Flask["Flask API (:5000) + CORS"]
    Flask --> TasksRoute["/api/tasks"]
    Flask --> HabitsRoute["/api/habits (+ /complete, /history, /status)"]
    TasksRoute --> DB["backend/data/lifesync.db (tasks)"]
    HabitsRoute --> DB2["backend/data/lifesync.db (habits, habit_logs)"]
    Home -->|"Unchanged"| Local["localStorage: Goals, Calendar, Activities"]
```

### Daily Check-In & Duplicate Prevention Sequence
```mermaid
sequenceDiagram
    participant User
    participant Card as HabitCard.jsx
    participant Home as HomePage.jsx
    participant API as src/api/api.js
    participant Flask as Flask + SQLite (habit_logs)

    User->>Card: Click check-in for selected date
    Card->>Home: onCompleteHabitForDate(habit.id, selectedDate)
    Home->>Home: Add habit.id to pendingHabitIds (lock button)
    Home->>API: POST /api/habits/{id}/complete { date }
    API->>Flask: INSERT INTO habit_logs (UNIQUE habit_id, completion_date)
    alt New check-in (201 Created)
        Flask-->>Home: Updated habit (completedDates, streakDays)
        Home->>Home: Normalize habit & recalculate weekly progress + stats
    else Duplicate check-in (409 Conflict) or Error
        Flask-->>Home: Error JSON
        Home->>Home: Show error banner without corrupting state
    end
    Home->>Home: Remove habit.id from pendingHabitIds
```

---

## Habit Tracker API Contracts (`http://127.0.0.1:5000`)

- **`GET /api/habits`** → `200 OK`
  - Response: `{ "habits": [ { "id", "name", "description", "category", "completedDates", "streakDays", "completed", "createdAt" } ], "count": number }`
- **`POST /api/habits`** → `201 Created`
  - Body: `{ "name", "description", "category" }`
  - Response: `{ "message": "Habit created successfully.", "habit": { ... } }`
- **`PUT /api/habits/<id>`** → `200 OK`
  - Body: Partial or full habit fields (`name`, `description`, `category`)
  - Response: `{ "message": "Habit updated successfully.", "habit": { ... } }`
- **`DELETE /api/habits/<id>`** → `200 OK`
  - Response: `{ "message": "Habit deleted successfully.", "deletedId": number }`
- **`POST /api/habits/<id>/complete`** → `201 Created` / `409 Conflict`
  - Body: `{ "date": "YYYY-MM-DD" }`
  - Response: `{ "message": "...", "log": { "id", "habitId", "completionDate", "completed" }, "habit": { ... } }`
- **`GET /api/habits/<id>/history`** → `200 OK`
  - Response: `{ "habitId", "habitName", "history": [ { "id", "habitId", "completionDate", "completed" } ], "totalCompletions": number, "streakDays": number }`
- **`GET /api/habits/<id>/status?date=YYYY-MM-DD`** → `200 OK`
  - Response: `{ "habitId", "habitName", "date", "completed": boolean, "streakDays": number }`
