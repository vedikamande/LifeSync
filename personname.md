# LifeSync – Personal Life Management Dashboard Documentation

## Overview
**LifeSync** is a full-stack personal productivity dashboard built with **React.js + Vite** on the frontend and **Python Flask + SQLite** on the backend.

This document reflects **Phase 9 Part 4: Goal Management Integration** (building on Task Manager and Habit Tracker integration), where **Tasks**, **Habits**, and **Goals** communicate with Flask REST APIs backed by `backend/data/lifesync.db`, while **Calendar Events** continue using browser `localStorage` until Calendar integration.

---

## Goal Management Integration Changes

### 1. Frontend Files Modified
- `frontend/src/api/api.js` (reused): Provides `fetchGoalsApi`, `createGoalApi`, `updateGoalApi`, and `deleteGoalApi` targeting `http://127.0.0.1:5000`.
- `frontend/src/pages/HomePage.jsx`:
  - Fetches goals on mount from `GET /api/goals` (`fetchGoalsApi`) and normalizes them with `normalizeGoal`.
  - Connects `handleAddGoal` (`POST /api/goals`), `handleEditGoal` (`PUT /api/goals/<id>`), `handleDeleteGoal` (`DELETE /api/goals/<id>`), and `handleSetGoalProgress` (`PUT /api/goals/<id>` with `{ progress }`).
  - Tracks loading (`isGoalsLoading`), error (`goalsError`), success (`goalSuccessMessage`), and `pendingGoalIds` to guard against duplicate requests.
  - Preserves existing `localStorage` keys untouched (no writes to `lifesync_goals`, no automatic `localStorage` deletion).
  - Keeps **Task Manager** and **Habit Tracker** on Flask + SQLite and **Calendar Events** on `localStorage` untouched.
- `frontend/src/components/GoalsSection.jsx`: Displays loading, API error (with **Retry** and **Dismiss**), and success banners; awaits async save/delete calls before closing modals; preserves search, category/status filtering, target-date sorting, and `GoalStats` (`Total goals`, `Completed goals`, `Active goals`, `Overdue goals`, `Overall progress`).
- `frontend/src/components/GoalModal.jsx`: Supports `isSubmitting`, `submitError`, initial `progress` selection (default `0%`), date/title validation, and duplicate-submit protection.
- `frontend/src/components/GoalCard.jsx`: Accepts `isBusy` to disable step (`-`/`+`), range slider, edit, and delete controls while requests are in flight.
- `frontend/src/utils/goalUtils.js`: Guards `filterGoals` against empty/undefined goal titles.
- `frontend/src/components/StatsCards.jsx` & `SettingsPanel.jsx`: Reflects live SQLite Goals data alongside Tasks and Habits.

---

## Architecture & Sequence Diagrams

### Tasks + Habits + Goals Full-Stack Architecture
```mermaid
flowchart LR
    TasksUI["TodayTasks.jsx"] --> Home["HomePage.jsx"]
    HabitsUI["HabitTracker.jsx"] --> Home
    GoalsUI["GoalsSection.jsx / GoalModal.jsx / GoalStats.jsx"] --> Home
    Home -->|"src/api/api.js (Fetch JSON)"| Flask["Flask API (:5000) + CORS"]
    Flask --> TasksRoute["/api/tasks"]
    Flask --> HabitsRoute["/api/habits (+ logs)"]
    Flask --> GoalsRoute["/api/goals"]
    TasksRoute --> DB["backend/data/lifesync.db"]
    HabitsRoute --> DB
    GoalsRoute --> DB
    Home -->|"Unchanged"| Local["localStorage: Calendar Events & Activities"]
```

### Goal Progress & Auto-Completion Sequence
```mermaid
sequenceDiagram
    participant User
    participant Card as GoalCard.jsx
    participant Home as HomePage.jsx
    participant API as src/api/api.js
    participant Flask as Flask + SQLite (goals)

    User->>Card: Adjust progress (e.g. +10% or 100%)
    Card->>Home: onSetGoalProgress(goal.id, nextProgress)
    Home->>Home: Add goal.id to pendingGoalIds (lock controls)
    Home->>API: PUT /api/goals/{id} { progress }
    API->>Flask: UPDATE goals SET progress, status WHERE id = ?
    Note over Flask: progress == 100 -> status = "Completed"<br/>targetDate < today -> status = "Overdue"
    Flask-->>Home: 200 OK { goal }
    Home->>Home: Update goals state, GoalStats KPIs, and StatsCards
    Home->>Home: Remove goal.id from pendingGoalIds
```

---

## Goal Management API Contracts (`http://127.0.0.1:5000`)

- **`GET /api/goals`** → `200 OK`
  - Response: `{ "goals": [ { "id", "title", "description", "category", "startDate", "targetDate", "progress", "status", "createdAt" } ], "count": number }`
- **`POST /api/goals`** → `201 Created`
  - Body: `{ "title", "description", "category", "startDate", "targetDate", "progress" }`
  - Response: `{ "message": "Goal created successfully.", "goal": { ... } }`
- **`PUT /api/goals/<id>`** → `200 OK`
  - Body: Partial or full goal fields (`title`, `description`, `category`, `startDate`, `targetDate`, `progress`)
  - Response: `{ "message": "Goal updated successfully.", "goal": { ... } }`
- **`DELETE /api/goals/<id>`** → `200 OK`
  - Response: `{ "message": "Goal deleted successfully.", "deletedId": number }`
