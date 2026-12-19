# Tempo

> A calm, focus-first multi-user personal To-Do web application built around time.

Tempo pairs a clean, distraction-free editorial aesthetic with strict per-user privacy. Every task is scoped server-side to the authenticated account—there are no admin panels, no shared boards, and no task assignment to other users.

---

## Key Features

### Core Requirements
- **User accounts:** Register, sign in, and sign out with isolated accounts per user.
- **Full task management:** Create, view, edit (including inline title editing and the slide-over `TaskDrawer`), delete, complete, and reopen tasks with `title`, `description`, `priority` (`low` / `medium` / `high`), and `dueDate` (date + time, stored in UTC). Also supports bulk selection to complete or delete multiple tasks at once with undo.
- **Task overview & filtering:** Single segmented Tasks control (`All` / `Pending` / `Overdue` / `Upcoming` / `Completed`) with live counts, day-grouped task list with sticky headers (`Overdue`, `Today`, `Tomorrow`, `This week`, `Later`, `No date`), server-side partial search, and a unified **Filters** popover (priority, status, sort, and custom date-range picker with `Today`, `This week`, `Next 7 days`, and `Custom` presets).
- **Profile & security:** Update name and email (lowercased/trimmed, duplicate returns `409`), and change password (requires current password, rate-limited).

### Signature Features
- **Natural-language quick-add:** Type `"Submit report tomorrow 5pm !high"`, `"Dentist Fri 10:30am #low"`, or `"Pay rent in 3 days"` and see a live parsed preview before saving.
- **Today focus view:** Time-of-day greeting, animated SVG progress ring (`completed / total`), onboarding empty state with clickable quick-add examples for new users, timeline grouped into **Morning**, **Afternoon**, and **Evening**, and an **End-of-day review** prompt after 6pm with one-click `"Move to tomorrow"`.
- **Focus mode:** Start a 25-minute timer on any pending task in a floating widget; completed sessions are logged to the owner-scoped `/api/focus-sessions` API and surfaced on Insights.
- **Live relative time:** Overdue **pending** tasks display distinct styling with live labels (`2 days late`), while upcoming tasks tick live (`in 3 hours`, `in 14m`). Completed tasks fade softly and show relative completion times (`Completed 2h ago`) and are never marked overdue.
- **Command palette & keyboard shortcuts:** `Ctrl/Cmd+K` opens the command palette. Shortcuts: `n` (new task), `/` (search), `e` (edit selected), `Space` (toggle complete).
- **5-second soft undo toast:** Deleting a task optimistically hides it and **defers the actual `DELETE` request** until the 5-second toast expires—clicking Undo cancels the timer and restores the task with zero re-creation. Toggling complete and bulk actions also support instant undo.
- **Personal insights:** User-only weekly completions bar chart (`recharts`), focus minutes this week/today, on-time completion rate, day streak, and a 28-day activity **heatmap** computed in the client's IANA timezone.
- **Resilience & design system:** Warm alabaster light mode and deep slate-obsidian dark mode (follows system preference + manual toggle), Fraunces + Plus Jakarta Sans + JetBrains Mono typography, custom SVG logo, skeleton loaders, dedicated 404 page, React error boundary, offline connection banner, responsive mobile-first layout, reduced-motion support, and ARIA/keyboard accessibility.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite 6, React Router 6, TanStack Query 5, Recharts, Lucide Icons, custom CSS design tokens |
| **Backend** | Node.js, Express 4, Mongoose 8, MongoDB |
| **Auth & Security** | `bcryptjs`, `jsonwebtoken` (httpOnly cookie), `helmet`, `cors`, `express-rate-limit`, `express-mongo-sanitize`, `zod` |
| **Testing & Tooling** | Jest, Supertest, `mongodb-memory-server`, Vitest, ESLint, Prettier, `concurrently` |

---

## Screenshots

| Login | Today Focus View |
|---|---|
| ![Login view](docs/screenshots/login.png) | ![Today view](docs/screenshots/today.png) |

| Tasks (Segmented & Grouped) | Profile & Security |
|---|---|
| ![Tasks view](docs/screenshots/tasks.png) | ![Profile view](docs/screenshots/profile.png) |

---

## Folder Structure

```text
Getfly Task/
├── package.json              # Root scripts (dev, dev:memory, test, lint, format, seed)
├── eslint.config.js          # Shared ESLint flat config
├── .prettierrc.json          # Prettier config
├── docs/screenshots/         # Captured app screenshots
├── server/                   # Express + Mongoose API (layered architecture)
│   ├── .env.example
│   ├── src/
│   │   ├── app.js            # Express app (helmet, cors, sanitize, routes, errors)
│   │   ├── server.js         # DB bootstrap + graceful shutdown
│   │   ├── config/           # Zod-validated env vars & MongoDB connection
│   │   ├── models/           # User, Task, FocusSession Mongoose schemas + indexes
│   │   ├── validators/       # auth, profile, task, focusSession Zod schemas
│   │   ├── middleware/       # auth, validate, rateLimit, errorHandler
│   │   ├── utils/            # AppError, asyncHandler, cookie helpers, TZ helpers
│   │   ├── services/         # auth, profile, task, insights, focusSession
│   │   ├── controllers/      # auth, profile, task, insights, focusSession
│   │   ├── routes/           # index, auth, profile, task, insights, focusSession
│   │   └── seed/             # seedData.js + seed.js CLI script
│   └── tests/                # setup, auth, tasks, privacy, focusSessions (Jest)
└── client/                   # React + Vite SPA
    ├── .env.example
    ├── index.html            # Google Fonts + flash-free theme init
    ├── vite.config.js        # /api proxy + Vitest config
    └── src/
        ├── api/              # client, auth, profile, tasks, insights, focus
        ├── context/          # AuthContext, ThemeContext, UndoToastContext, FocusContext
        ├── hooks/            # useTasks, useInsights, useNow, useKeyboardShortcuts
        ├── utils/            # nlParser, datePresets, taskGrouping, passwordStrength (+ .test.js), time, validation
        ├── components/       # Layout, QuickAddBar, TaskRow, TaskDrawer, TaskModal, TaskCard,
        │                     # FiltersPopover, DateRangePicker, BulkActionBar, FocusWidget,
        │                     # OnboardingEmptyState, EodReviewBanner, WeeklyHeatmap, ProgressRing,
        │                     # CommandPalette, PasswordInput, UndoToast, Skeletons, EmptyState,
        │                     # ErrorBoundary, ConnectionBanner, ProtectedRoute, Logo
        ├── pages/            # Login, Register, Today, Tasks, Insights, Profile, NotFound
        └── styles/           # tokens.css & global.css
```

---

## Setup & Running Locally

### Prerequisites
- Node.js `>= 18` (tested on `v24.16.0`) and npm
- MongoDB running locally **or** a MongoDB Atlas connection string

### 1. Install dependencies
```bash
npm run install:all
```
Or install each package explicitly:
```bash
npm install
npm install --prefix server
npm install --prefix client
```

### 2. Configure environment variables
Copy the example files in both `server/` and `client/`:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Update `server/.env` with your `MONGODB_URI` and a strong random `JWT_SECRET` (e.g. `openssl rand -hex 32`). Never commit `.env` files.

### 3. Seed demo data (optional)
```bash
npm run seed
```
Demo credentials created by the seed script (demo-only):
- `demo@tempo.app` / `DemoPassword123!` (Aarav Mehta — tasks across Today, Overdue, Upcoming, and past 7 days)
- `maya@tempo.app` / `DemoPassword123!` (Maya Patel — separate private tasks to verify isolation)

### 4. Start frontend and backend
```bash
npm run dev
```
- Frontend: http://localhost:5173 (proxies `/api` to `http://localhost:5000`)
- Backend API: http://localhost:5000/api/health

> **Opt-in in-memory MongoDB (development/demos only):**
> If you don't have a local `mongod` installed, you can run `npm run dev:memory` (sets `USE_MEMORY_DB=true`), which launches an ephemeral `mongodb-memory-server` instance and auto-seeds the two demo accounts on startup. **`USE_MEMORY_DB=true` refuses to run when `NODE_ENV=production`.**

---

## Environment Variables

### Server (`server/.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `NODE_ENV` | No | `development` | `development`, `test`, or `production` |
| `PORT` | No | `5000` | Port for the Express API server |
| `MONGODB_URI` | Yes* | `mongodb://127.0.0.1:27017/tempo` | MongoDB connection string (*unused only when `USE_MEMORY_DB=true` in non-production) |
| `USE_MEMORY_DB` | No | `false` | Opt-in ephemeral MongoDB for local testing/demos; **blocked in production** |
| `JWT_SECRET` | Yes | — | Secret key used to sign JWTs (min 16 chars; use a 32+ byte random value in prod) |
| `JWT_EXPIRES_IN` | No | `7d` | JWT & cookie lifetime (e.g. `7d`, `24h`) |
| `CORS_ORIGIN` | Yes | `http://localhost:5173` | Allowed frontend origin(s), comma-separated, exact match |
| `COOKIE_NAME` | No | `tempo_token` | Name of the httpOnly auth cookie |
| `COOKIE_SAMESITE` | No | `lax` | Cookie `SameSite` policy (`lax`, `strict`, or `none`) |
| `COOKIE_SECURE` | No | `false` (dev) / `true` (prod) | Send cookie only over HTTPS |

> **Cross-domain production deployments:** If the frontend and backend are hosted on different domains (e.g., Vercel + Render), set `COOKIE_SAMESITE=none`, `COOKIE_SECURE=true`, `CORS_ORIGIN=https://your-frontend.example.com`, and `VITE_API_URL=https://your-api.example.com` on the client build.

### Client (`client/.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `VITE_API_URL` | No | *(empty)* | Leave empty in dev to use Vite's `/api` proxy; set to backend origin in cross-origin production builds |
| `VITE_SHOW_DEMO_LOGIN` | No | `false` | Set to `true` to show an optional "Try the demo account" button on the Login page |

---

## How User Accounts & Private Tasks Are Handled

1. **Authentication flow:**
   - Passwords are hashed with `bcryptjs` (salt rounds: 12 in prod/dev, 4 in test).
   - `passwordHash` has `select: false` in the Mongoose schema and is stripped in `toJSON`, so it is never returned by any endpoint.
   - On register/login, the server signs a JWT (`{ sub: userId }`) and sets it in an **httpOnly** cookie configured with env-driven `SameSite` and `Secure` flags. Logout clears the cookie.
   - Login returns a generic `"Invalid email or password"` error for both unknown emails and wrong passwords.
2. **Server-assigned `owner`:**
   - Every task has a required `owner: ObjectId` referencing `User`.
   - `POST /api/tasks` strips unknown fields via Zod and **always** sets `owner: req.user.id` from the verified session—never from `req.body`.
3. **Ownership-scoped queries & `404` strategy:**
   - Every single-task read, update, toggle, and delete queries `{ _id: taskId, owner: req.user.id }`.
   - Both non-existent IDs, malformed ObjectIds, and tasks owned by another user return **`404 Not Found`** (`"Task not found"`) rather than `403`, so task existence is never leaked.
   - List queries (`GET /api/tasks`) and aggregations (`GET /api/insights`) always filter by `owner: req.user.id`.
4. **Input & query hardening:**
   - `express-mongo-sanitize` strips `$` and `.` keys across `req.body`, `req.query`, and `req.params`.
   - Zod strictly coerces query parameters to strings/enums/numbers and rejects invalid values.
   - Auth routes (`/register`, `/login`) and password change (`PATCH /api/profile/password`) are rate-limited.
5. **Automated isolation tests:**
   - `server/tests/privacy.test.js` registers two users (Alice and Bob) and proves Bob cannot list, search, read, edit, complete, reopen, or delete Alice's tasks, nor spoof `owner` on creation, nor see Alice's insights.

---

## API Reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server health check |
| `POST` | `/api/auth/register` | Public | Register account, set httpOnly cookie (`409` on duplicate email) |
| `POST` | `/api/auth/login` | Public | Authenticate user, set httpOnly cookie |
| `POST` | `/api/auth/logout` | Public | Clear auth cookie |
| `GET` | `/api/auth/me` | Required | Get currently authenticated user |
| `GET` | `/api/profile` | Required | Fetch profile details |
| `PATCH` | `/api/profile` | Required | Update `name` and/or `email` (`409` on duplicate email) |
| `PATCH` | `/api/profile/password` | Required | Change password (requires `currentPassword`, rate-limited) |
| `GET` | `/api/tasks` | Required | Paginated list. Query: `view` (`all`/`today`/`pending`/`completed`/`overdue`/`upcoming`), `status`, `priority`, `search`, `dueFrom`, `dueTo`, `tz`, `sort`, `page`, `limit` |
| `POST` | `/api/tasks` | Required | Create task (owner assigned server-side) |
| `GET` | `/api/tasks/:id` | Required | Read single task (`404` if missing or not owner) |
| `PATCH` | `/api/tasks/:id` | Required | Update task fields (`404` if missing or not owner) |
| `PATCH` | `/api/tasks/:id/toggle` | Required | Toggle pending ↔ completed (`404` if missing or not owner) |
| `DELETE` | `/api/tasks/:id` | Required | Delete task (`404` if missing or not owner) |
| `GET` | `/api/insights` | Required | Personal weekly completions, on-time rate, streak, and priority breakdown (`?tz=<IANA>`) |
| `POST` | `/api/focus-sessions` | Required | Log a focus session (owner from session; rejects foreign `taskId` with `404`) |
| `GET` | `/api/focus-sessions/summary` | Required | Own focused minutes & daily buckets (`?tz=<IANA>&days=28`) |
| `DELETE` | `/api/focus-sessions/:id` | Required | Delete own focus session (`404` if missing or not owner) |

---

## Testing & Verification

- **Server (`server/tests/` — Jest + Supertest + `mongodb-memory-server`):** `auth.test.js`, `tasks.test.js`, `privacy.test.js`, and `focusSessions.test.js`.
- **Client (`client/src/utils/` — Vitest):** `nlParser.test.js`, `datePresets.test.js`, `taskGrouping.test.js`, and `passwordStrength.test.js`.

```bash
# Run both server (Jest + Supertest + mongodb-memory-server) and client (Vitest) tests
npm test

# Or individually
npm run test:server
npm run test:client

# Lint & production build
npm run lint
npm run build
```

---

## Design Decisions & Trade-offs

- **Escaped regex search vs. MongoDB text index:** We use an owner-scoped, regex-escaped partial match (`RegExp(escapeRegex(q), 'i')`) on `title` and `description` so queries like `(Q4)` or `rep` match substrings immediately without tokenization surprises. Consequently, we intentionally omitted an unused MongoDB text index and kept targeted compound indexes `{ owner: 1, status: 1, dueDate: 1 }` and `{ owner: 1, completedAt: -1 }`.
- **Deferred delete for Undo:** Instead of deleting immediately and re-creating on Undo (which changes `_id`, timestamps, and risks losing state), Tempo hides the task optimistically and waits 5 seconds before issuing `DELETE /api/tasks/:id`. Cancelling restores the cached snapshot cleanly.
- **Timezone-aware queries with built-in `Intl`:** All dates are stored in UTC. The client sends its IANA timezone (and explicit `dueFrom`/`dueTo` ISO bounds for Today). The server computes local day boundaries and 7-day streaks using Node's native `Intl.DateTimeFormat`, avoiding heavy date libraries.
- **Zero-dependency design system CSS:** Using custom CSS variables (`tokens.css`) and semantic classes keeps the visual identity distinct, fast, and easy to theme without fighting Bootstrap/Material defaults.

---

## Future Improvements

- Recurring tasks (daily / weekly / custom RRULE)
- Browser push / email reminders for upcoming deadlines
- Subtasks / checklists inside a task drawer
- Drag-and-drop rescheduling between Today timeline buckets
- CSV / JSON personal data export
