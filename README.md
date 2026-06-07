# ⚡ Quicker Notes

A polished, full-stack note-taking app — sign up, jot ideas, and they **save
themselves** to PostgreSQL as you type. Dark, vibrant, "Gen Z" UI with smooth
animations, rounded cards, and a premium feel.

| | |
|---|---|
| **Frontend** | React Native (Expo) |
| **Backend** | Node.js + Express |
| **Database** | PostgreSQL |
| **Auth** | JWT + bcrypt |

## Features

- 🔐 **Auth** — sign up / log in, sessions persist across app restarts.
- 🗂️ **Dashboard** — notes in a clean list, each showing title, created date and
  last-modified time. Sorted by **pinned first, then last modified (newest first)**.
- ✍️ **Editor with auto-save** — every change is debounced and written to PostgreSQL;
  a live status shows "Typing… → Saving… → All changes saved".
- ➕ **Create** notes instantly, 🗑️ **delete** with confirmation (optimistic),
  🚪 **log out** anytime.
- 🎨 Gradient accents, spring-animated buttons & cards, branded splash, dark theme.

---

## Prerequisites

- **Node.js** 18+ and npm
- **PostgreSQL** 12+ running locally (or reachable)
- **Expo Go** app on your phone, or an Android/iOS emulator
  (`npm i -g expo-cli` is optional — `npx expo` works too)

---

## 1. Backend setup

```bash
cd backend
npm install

# Configure environment
cp .env.example .env        # Windows: copy .env.example .env
```

Edit `.env` and set your PostgreSQL credentials and a JWT secret:

```env
DB_HOST=127.0.0.1
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_postgres_password
DB_NAME=quicker_notes
JWT_SECRET=some_long_random_string
```

Create the database and tables, then start the API:

```bash
npm run db:init     # creates the `quicker_notes` DB + tables (safe to re-run)
npm run dev         # starts on http://localhost:4000 with auto-reload
```

You should see:

```
✓ Connected to PostgreSQL.
🚀 Quicker Notes API listening on http://0.0.0.0:4000
```

Quick check: open <http://localhost:4000/api/health> → `{"status":"ok"}`.

> Prefer to run the SQL yourself? First `createdb quicker_notes`, then
> `psql -d quicker_notes -f backend/src/db/schema.sql`.

---

## 2. Frontend setup

```bash
cd frontend
npm install
npm start           # or: npx expo start
```

Then:
- Press **a** for an Android emulator, **i** for an iOS simulator, or
- Scan the QR code with **Expo Go** on a physical phone.

### Connecting the app to the backend

A phone/emulator can't reach `localhost` — that means the device itself. The app
tries to auto-detect your computer's LAN IP from Expo, which works for most
setups. If the app can't reach the server, set the URL explicitly:

```bash
# from the frontend/ directory — use YOUR machine's LAN IP
# (Windows: `ipconfig`, macOS/Linux: `ifconfig` / `ip addr`)
#
# PowerShell:
$env:EXPO_PUBLIC_API_URL="http://192.168.1.50:4000"; npm start
#
# macOS/Linux:
EXPO_PUBLIC_API_URL="http://192.168.1.50:4000" npm start
```

Make sure your phone and computer are on the **same Wi-Fi network**, and that
your firewall allows inbound connections on port 4000.

> **Android emulator** reaches your machine at `http://10.0.2.2:4000` (handled
> automatically). **iOS simulator** can use `localhost` directly.

---

## Project structure

```
QuickerNotes/
├── backend/    Express API (controllers, routes, PostgreSQL pool, JWT auth)
└── frontend/   Expo app (screens, components, theme, navigation)
```

See **CLAUDE.md** for a full file-by-file map, the API reference table, and the
architecture conventions used throughout the codebase.

---

## Tech & design notes

- **Auto-save**: the editor debounces edits (700ms) and `PUT`s the note; a final
  flush runs when you leave the screen. Empty brand-new notes are auto-discarded.
- **Sorting**: `GET /api/notes` orders by `pinned DESC, updated_at DESC` (pinned
  first, then most-recently-edited). A PostgreSQL trigger (`notes_bump_updated_at`)
  bumps `updated_at` whenever a note's title or content changes.
- **Security**: passwords hashed with bcrypt, JWT-protected note routes scoped
  per user, rate-limited auth endpoints, `helmet` headers.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| `✗ Could not connect to PostgreSQL` | Is PostgreSQL running? Are `.env` DB creds correct? |
| App shows "Can't reach the server" | Set `EXPO_PUBLIC_API_URL` to your LAN IP; same Wi-Fi; open port 4000. |
| `db:init` fails on access denied | The `DB_USER` needs permission to create databases. |
| Changes don't re-sort | The dashboard reloads on focus — pull to refresh to force it. |

---

Built with ⚡ by the Quicker Notes project.
