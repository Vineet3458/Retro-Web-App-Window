# PixelOS 98 — MERN + MVC Retro Desktop Showcase

> *A 7th-semester BTech CSE full-stack capstone bringing a Windows 98-inspired desktop OS to the browser — backed by MongoDB, Express, React 18, Node.js, Socket.IO, Web Audio synthesis, and hand-crafted 16×16 SVG pixel art.*

PixelOS 98 combines a custom zero-dependency Win98 window manager and 10 interactive applications with an MVC-structured Node.js/Express REST API, Mongoose persistence (with automatic JSON offline fallback), and real-time Socket.IO synchronization across connected clients.

---

## Tech Stack

| Layer | Technology | Role |
|---|---|---|
| **Database** | MongoDB + Mongoose 8 (with JSON fallback store) | Persists Virtual File System (VFS), portfolio profile, contact/guestbook messages, OS settings, Minesweeper high scores, and system telemetry events |
| **Backend** | Node.js + Express 4 (MVC) | REST API (`/api/*`), Helmet security headers, CORS, Morgan logging, rate limiting, and production static serving |
| **Realtime** | Socket.IO 4 | Live visitor presence (`os:presence`), kernel telemetry, real-time VFS sync, instant contact/guestbook alerts, settings broadcast, and high-score notifications |
| **Frontend** | React 18 + Vite 5 + Tailwind CSS 3 (MVC) | Modular desktop shell (`views/`), custom React controllers (`controllers/`), REST & Socket services (`services/`), and domain models (`models/`) |
| **Graphics & Icons** | Retro-Pixelizer-inspired `16×16` SVG sprites + HTML5 Canvas | 47+ crisp integer-grid `<rect>` SVG sprites (`PixelIcon`), 5 retro palettes (`GAMEBOY`, `CGA`, `NES`, `C64`, `NEON`), and Paint Retro-Pixelizer filter |
| **Audio** | Web Audio API (`audioEngine.js`) | 6-track 8-bit chiptune step sequencer, FFT `AnalyserNode` visualizer, and synthesized Win98 UI sound effects |

---

## Applications Inside PixelOS 98

- **My Portfolio** — Dynamic MongoDB-backed showcase (Home, Projects, Skills) with `<PixelIcon>` badges, validated Contact Form (`POST /api/messages`), live Public Guestbook, and real-time Contact Inbox with Mark Read/Unread & Delete controls.
- **File Explorer** — MongoDB-backed Virtual File System (`/C:/Documents`, `/C:/Pictures`, `/C:/Projects`, Recycle Bin) with create, rename, trash/restore, and app launch integration.
- **Notepad** — Text & code editor connected to the VFS (`Save` / `Save As`), word/char counter, and word-wrap toggle.
- **MS Paint** — HTML5 Canvas pixel studio with drawing tools, multi-step undo/redo (`usePaintHistory`), Retro-Pixelizer palette/dither filter, and VFS PNG persistence.
- **Terminal** — Real server-executed shell (`/api/system/terminal/exec`) supporting VFS commands (`ls`, `cd`, `pwd`, `tree`, `cat`, `mkdir`, `touch`, `echo >`, `rm`), `neofetch`, `who`, `skills`, `projects`, `contact`, `scores`, `logs`, `open <app|file>`, and `sudo hire me`.
- **Minesweeper** — Classic minesweeper with Beginner/Intermediate/Expert presets and persistent Top 10 leaderboard (`POST /api/scores`).
- **Media Player (PixelAmp 98)** — Live Web Audio API chiptune sequencer with 6 built-in tracks, real-time spectrum bars, shuffle, repeat, and volume controls.
- **Calculator** — Full keyboard-supported (`0-9`, `.`, `+`, `-`, `*`, `/`, `%`, `Enter`/`=`, `Backspace`, `Escape`) calculator with `MC/MR/M+/M-/MS` memory, error guards (`1/0`, `√-x`), and running history.
- **Display & OS Settings** — Unified 5 pixel-art PNG scene wallpapers + 6 Win98 solid colors, 3 OS themes (`win98-classic`, `win98-dark`, `high-contrast`), CRT scanlines/animations/sound/skip-boot toggles, per-event Web Audio SFX preview (`▶`), and MongoDB + Socket.IO sync.
- **About PixelOS (System Properties)** — Cohesive Win98 System Properties dialog displaying live MERN telemetry (`dbMode`, `socketStatus`, `onlineCount`, uptime, heap usage, record counts), MVC architecture overview, quick app launcher, and kernel logs.

---

## MVC Project Structure

```text
pixelos98/
├── package.json                  # Root monorepo scripts (install:all, dev, seed, build, start)
├── .env.example                  # Sample environment variables (PORT, MONGODB_URI, CLIENT_URL, ADMIN_PIN)
├── README.md
│
├── server/                       # Express + Mongoose + Socket.IO Backend (MVC)
│   ├── package.json
│   ├── server.js                 # HTTP server, DB bootstrap, auto-seed, Socket.IO init
│   ├── app.js                    # Express middleware, /api mount, production SPA fallback
│   ├── config/
│   │   ├── env.js                # Environment config & defaults
│   │   └── db.js                 # MongoDB connection + automatic JSON fallback detection
│   ├── models/                   # Mongoose Schemas
│   │   ├── VfsNode.js
│   │   ├── PortfolioProfile.js
│   │   ├── Message.js
│   │   ├── OsSettings.js
│   │   ├── HighScore.js
│   │   └── SystemEvent.js
│   ├── controllers/              # Route Request Handlers
│   │   ├── vfsController.js
│   │   ├── portfolioController.js
│   │   ├── messageController.js
│   │   ├── settingsController.js
│   │   ├── scoreController.js
│   │   └── systemController.js
│   ├── routes/                   # Express Routers
│   │   ├── index.js
│   │   ├── vfsRoutes.js
│   │   ├── portfolioRoutes.js
│   │   ├── messageRoutes.js
│   │   ├── settingsRoutes.js
│   │   ├── scoreRoutes.js
│   │   └── systemRoutes.js
│   ├── services/                 # Business Logic & Persistence Abstraction
│   │   ├── storeService.js       # Unified MongoDB / JSON-file storage layer
│   │   ├── vfsService.js         # VFS path normalization, tree builder & CRUD
│   │   ├── seedService.js        # Idempotent startup & CLI database seeding
│   │   └── telemetryService.js   # Presence tracking, telemetry snapshots & event logs
│   ├── middleware/
│   │   ├── errorHandler.js
│   │   ├── rateLimiter.js
│   │   └── validateRequest.js
│   ├── sockets/
│   │   ├── events.js             # Canonical Socket.IO event constants
│   │   └── index.js              # Socket.IO server lifecycle & heartbeat handlers
│   └── seed/
│       ├── seedData.js           # Seeded portfolio, VFS tree, settings, scores & messages
│       └── runSeed.js            # CLI seed runner (`npm run seed`)
│
└── client/                       # React 18 + Vite 5 + Tailwind 3 Frontend (MVC)
    ├── index.html
    ├── package.json
    ├── vite.config.js            # Proxies /api and /socket.io to Express (:5000)
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── public/
    │   ├── wallpaper_city.png
    │   ├── wallpaper_alley.png
    │   ├── wallpaper_rooftop.png
    │   ├── wallpaper_subway.png
    │   ├── wallpaper_forest.png
    │   └── PixelOS98-standalone.html
    └── src/
        ├── main.jsx              # Wraps <App /> in <OsProvider>
        ├── index.css             # Win98 [data-theme] tokens, bevel borders, scanlines
        ├── constants/
        │   ├── apps.js           # App IDs, default window geometry, desktop & start items
        │   ├── icons.js          # 47 16x16 sprite matrices + Retro-Pixelizer palettes
        │   ├── themes.js         # win98-classic, win98-dark, high-contrast definitions
        │   ├── wallpapers.js     # 5 PNG scenes + 6 Win98 solid colors
        │   └── zIndex.js         # Layered window/taskbar/toast z-index scale
        ├── models/               # Frontend Domain Models & Normalizers
        │   ├── portfolioModel.js
        │   ├── vfsModel.js
        │   └── windowModel.js
        ├── services/             # HTTP, Socket.IO & Web Audio Clients
        │   ├── apiClient.js
        │   ├── socketService.js
        │   ├── audioEngine.js
        │   ├── vfsApi.js
        │   ├── portfolioApi.js
        │   ├── settingsApi.js
        │   ├── scoresApi.js
        │   └── systemApi.js
        ├── controllers/          # React Context & Custom Controller Hooks
        │   ├── OsContext.jsx
        │   ├── useWindowManager.js
        │   ├── useVfsController.js
        │   └── usePaintHistory.js
        └── views/                # UI Components & Desktop Applications
            ├── App.jsx
            ├── components/
            │   ├── BootScreen.jsx
            │   ├── ContextMenu.jsx
            │   ├── Desktop.jsx
            │   ├── PixelIcon.jsx
            │   ├── Taskbar.jsx
            │   ├── ToastTray.jsx
            │   └── Window.jsx
            └── apps/
                ├── About.jsx
                ├── Calculator.jsx
                ├── FileExplorer.jsx
                ├── MediaPlayer.jsx
                ├── Minesweeper.jsx
                ├── Notepad.jsx
                ├── Paint.jsx
                ├── Portfolio.jsx
                ├── Settings.jsx
                └── Terminal.jsx
```

---

## REST API & Socket.IO Highlights

### REST Endpoints (`/api`)
- **Health & System**: `GET /api/health`, `GET /api/system/telemetry`, `GET /api/system/logs`, `POST /api/system/terminal/exec`
- **Virtual File System**: `GET /api/vfs/tree`, `GET /api/vfs/nodes`, `GET /api/vfs/resolve`, `POST /api/vfs/nodes`, `PUT /api/vfs/nodes/:id`, `DELETE /api/vfs/nodes/:id`, `POST /api/vfs/nodes/:id/restore`, `DELETE /api/vfs/recycle-bin`
- **Portfolio & Messages**: `GET /api/portfolio`, `PUT /api/portfolio` (`x-admin-pin`), `GET /api/messages`, `POST /api/messages`, `PATCH /api/messages/:id/read`, `DELETE /api/messages/:id`
- **OS Settings**: `GET /api/settings`, `PATCH /api/settings`, `POST /api/settings/reset`
- **High Scores**: `GET /api/scores`, `POST /api/scores`

### Socket.IO Events
- **Presence & Telemetry**: `os:presence`, `os:heartbeat`, `system:telemetry`, `system:event`
- **VFS Sync**: `vfs:created`, `vfs:updated`, `vfs:deleted`, `vfs:restored`, `vfs:tree_sync`
- **Messages & Settings**: `message:new`, `message:read`, `message:deleted`, `settings:updated`, `score:new`

---

## Setup & Run Instructions

**Prerequisites:** Node.js 18+ (MongoDB 6+ optional — if MongoDB is unavailable locally, the server automatically falls back to a local JSON store).

1. **Install all dependencies (root, server, and client):**
   ```bash
   npm run install:all
   ```

2. **Configure environment (optional):**
   Copy `.env.example` to `.env` (or `server/.env`) and adjust `PORT`, `MONGODB_URI`, `CLIENT_URL`, or `ADMIN_PIN` as needed.

3. **Seed initial MongoDB / JSON data:**
   ```bash
   npm run seed
   ```

4. **Start full-stack development servers (Express API `:5000` + Vite `:5173`):**
   ```bash
   npm run dev
   ```
   Open [http://localhost:5173](http://localhost:5173) in your browser.

5. **Production build & start:**
   ```bash
   npm run build
   npm start
   ```

---

## License

MIT
