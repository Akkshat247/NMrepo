# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project: Quicker Notes

A full-stack note-taking app with a polished, dark, "Gen Z" aesthetic.

- **Frontend:** React Native (Expo) — `frontend/`
- **Backend:** Node.js + Express — `backend/`
- **Database:** PostgreSQL

A user signs up / logs in, lands on a notes dashboard, and creates/edits/deletes
notes. Notes **auto-save** to PostgreSQL as the user types and are sorted by
**pinned first, then last modified descending** (most-recently-edited first).
The UI supports **light/dark mode** (toggle persists), note **pinning**, and
in-app dialogs (no browser `alert`/`confirm`).

## Repository layout

```
QuickerNotes/
├── CLAUDE.md                 ← you are here
├── README.md                 ← full setup + run instructions
├── backend/                  ← Express API
│   ├── server.js             ← app bootstrap, middleware, route mounting
│   ├── .env.example          ← copy to .env and fill in
│   └── src/
│       ├── config/db.js      ← pg (node-postgres) connection pool + health check
│       ├── db/
│       │   ├── schema.sql    ← users + notes tables
│       │   └── init.js       ← `npm run db:init` applies schema.sql
│       ├── middleware/
│       │   ├── auth.js       ← signToken() + requireAuth (JWT)
│       │   └── errorHandler.js ← asyncHandler, 404, central error handler
│       ├── controllers/
│       │   ├── authController.js   ← signup / login / me
│       │   └── notesController.js  ← list / get / create / update / delete
│       └── routes/
│           ├── authRoutes.js
│           └── notesRoutes.js
└── frontend/                 ← Expo React Native app
    ├── App.js                ← provider stack (SafeArea→Theme→Auth→Dialog→Nav) + StatusBar
    └── src/
        ├── api/client.js     ← axios instance, base-URL resolution, AuthAPI/NotesAPI/TagsAPI
        ├── context/AuthContext.js ← session state, login/signup/logout, restore-on-launch
        ├── navigation/RootNavigator.js ← auth vs app stacks
        ├── theme/
        │   ├── theme.js      ← lightColors/darkColors palettes, gradients, spacing, radius, typography, shadow, transition
        │   └── ThemeContext.js ← ThemeProvider + useTheme(); active palette, persisted toggle
        ├── utils/date.js     ← relativeTime / shortDate (parses MySQL DATETIME safely)
        ├── components/        ← GradientButton, Input, NoteCard, EmptyState, Logo, AuthHero,
        │                        ThemeToggle, DialogProvider, TagManager, TagPicker
        └── screens/           ← Login, SignUp, Dashboard, NoteEditor
```

## Architecture notes / conventions

### Backend
- **Auth:** JWT in `Authorization: Bearer <token>`. `requireAuth` sets `req.userId`;
  every `/api/notes` route is scoped to that user. Passwords hashed with bcrypt.
- **Every note query is scoped by `user_id`** — never return another user's notes.
  Follow this pattern for any new note endpoint.
- **`updated_at`** is bumped by the `notes_bump_updated_at` trigger (PostgreSQL
  has no MySQL-style `ON UPDATE CURRENT_TIMESTAMP`). The trigger fires only when a
  note's **title or content** changes — so `setPin`/`setTag` can update a row
  without reshuffling the "sort by last modified" order. Don't set `updated_at`
  manually. `updateNote` deliberately **skips no-op writes** so the sort order
  doesn't churn when nothing changed.
- **Queries use `pg`:** placeholders are `$1, $2, …` (not `?`), `pool.query(...)`
  resolves to `{ rows, rowCount }`, and inserts/updates use `RETURNING *` to get
  the row back (there's no `insertId`). The duplicate-key error code is `23505`.
- **Errors:** wrap async handlers in `asyncHandler(...)` so rejections reach the
  central `errorHandler`. Return `{ error: "message" }` with an appropriate status.
- **Timestamps** are returned as strings (a `pg` type parser overrides OID 1114 so
  `timestamp` columns come back as `"YYYY-MM-DD HH:MM:SS"` rather than JS `Date`s) —
  the client parses them via `utils/date.js`.

### Frontend
- **Base URL resolution** (`src/api/client.js`): tries to infer the dev machine's
  LAN IP from Expo's `hostUri` so a physical phone can reach the API. Override with
  `EXPO_PUBLIC_API_URL` if needed. Android emulator falls back to `10.0.2.2`.
- **Auth gating:** `RootNavigator` shows the auth stack or app stack based on
  `useAuth().isAuthenticated`. Logging in/out flips stacks automatically — screens
  do not navigate manually after auth.
- **Auto-save** lives in `NoteEditorScreen`: edits are debounced (`AUTOSAVE_DELAY`,
  700ms) then `PUT /api/notes/:id`. A final flush runs on `beforeRemove`. Brand-new
  notes left completely empty are deleted on exit so the dashboard stays clean.
- **Dashboard refresh:** uses `useFocusEffect` to reload on focus, so returning
  from the editor reflects edits and re-sorts.
- **Theming:** `theme/theme.js` exports the `lightColors`/`darkColors` palettes
  plus static tokens (spacing / radius / typography / gradients / shadow /
  transition). `theme/ThemeContext.js` (`ThemeProvider` + `useTheme()`) holds the
  active `mode`/`colors` and persists the toggle to AsyncStorage. Read colors via
  `useTheme()` so components recompute styles when the theme flips; pull static
  tokens straight from `theme.js`. Never hardcode hex values in screens.
- **Dialogs:** use `useDialog()` from `components/DialogProvider.js`
  (`confirm()` → `Promise<boolean>`, `notify()` → `Promise<void>`) instead of the
  browser's `alert`/`confirm`.
- **Provider order** (`App.js`): SafeArea → Theme → Auth → Dialog → Navigation.
  A provider may only use hooks from providers above it.

## Common commands

```bash
# Backend
cd backend
npm install
cp .env.example .env        # then edit DB + JWT values
npm run db:init             # create database + tables
npm run dev                 # start API on http://localhost:4000 (nodemon)

# Frontend
cd frontend
npm install
npm start                   # Expo dev server; press a/i or scan QR
npm run android | ios | web # launch a specific target directly
```

There is **no test or lint tooling** configured in either package (no
`test`/`lint` scripts, no Jest/ESLint config). Backend scripts are `start`,
`dev`, `db:init`; frontend scripts are `start`/`android`/`ios`/`web`.

## API reference (all JSON)

| Method | Path                | Auth | Body                          | Notes |
|--------|---------------------|------|-------------------------------|-------|
| GET    | `/api/health`       | no   | —                             | liveness |
| POST   | `/api/auth/signup`  | no   | `{ name, email, password }`   | → `{ token, user }` |
| POST   | `/api/auth/login`   | no   | `{ email, password }`         | → `{ token, user }` |
| GET    | `/api/auth/me`      | yes  | —                             | restore session |
| GET    | `/api/notes`        | yes  | —                             | sorted by `pinned DESC, updated_at DESC` |
| POST   | `/api/notes`        | yes  | `{ title?, content? }`        | create (blank ok) |
| GET    | `/api/notes/:id`    | yes  | —                             | single note |
| PUT    | `/api/notes/:id`    | yes  | `{ title?, content? }`        | partial; powers auto-save |
| PATCH  | `/api/notes/:id/pin`| yes  | `{ pinned }`                  | toggle pin; keeps `updated_at` unchanged |
| PATCH  | `/api/notes/:id/tag`| yes  | `{ tagId\|null }`             | assign/clear the note's single tag; keeps `updated_at` |
| DELETE | `/api/notes/:id`    | yes  | —                             | |
| GET    | `/api/tags`         | yes  | —                             | user's tags (lazy-seeds defaults once) |
| POST   | `/api/tags`         | yes  | `{ name, color? }`            | create (unique name per user) |
| PUT    | `/api/tags/:id`     | yes  | `{ name?, color? }`           | rename / recolor |
| DELETE | `/api/tags/:id`     | yes  | —                             | delete; tagged notes become untagged |

## Gotchas
- The phone can't reach `localhost` — it means the phone itself. Use a LAN IP /
  `EXPO_PUBLIC_API_URL` (see README "Connecting the app to the backend").
- PostgreSQL must be running before `npm run db:init` / `npm run dev`; the server
  pings the DB on boot and exits with a clear message if it can't connect.
  `db:init` connects to the maintenance `postgres` database to `CREATE DATABASE`
  if needed, then applies `schema.sql` to `quicker_notes`.
- `.env` is gitignored. Never commit secrets; update `.env.example` when adding
  new config keys.
