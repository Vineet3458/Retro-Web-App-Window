# PixelOS 98 — A Retro Desktop in Your Browser

> *Because someone had to bring Windows 98 back — and actually make it work.*

This started as a personal challenge: how much of a real OS can you fake in the browser using only React and Tailwind? Turns out — a lot. PixelOS 98 is a fully interactive retro desktop environment with draggable/resizable windows, a custom window manager built from scratch, and 10 working apps including MS Paint (on raw Canvas), a real terminal, and Minesweeper.

No drag-and-drop libraries. No component frameworks. Every pixel of the window chrome is hand-crafted CSS.

---

## What's Inside

**Window Manager** — Drag, resize, minimize, maximize, and stack multiple windows at once. z-index is tracked with a counter, so clicking any buried window always brings it front. Built entirely on pointer events and a single React hook.

**MS Paint** — Canvas drawing app with pencil, brush, eraser, flood fill, shape tools, and a 24-color palette. Pure HTML5 Canvas — no wrappers.

**Terminal** — Interactive shell with 15+ commands: `neofetch`, `matrix`, `skills`, `joke`, `ls`, `whoami` and more. The `matrix` command does exactly what you think. Command history works with arrow keys.

**Minesweeper** — Classic 9×9, timer, flag counter, flood-fill reveal on empty cells. First click is guaranteed safe.

**File Explorer** — Tree sidebar, expandable folders, icon/list toggle, virtual filesystem. Fully simulated but feels real.

**Media Player** — Playlist player with animated equalizer visualizer, shuffle, repeat, and volume.

**Calculator** — Scientific calculator with M+/MR/MC memory and a running history panel.

**Notepad** — Word count, char count, word-wrap toggle. Simple, works great.

**Settings** — Live wallpaper switching (5 custom wallpapers), desktop theme color picker.

**Portfolio** — Tabbed personal portfolio embedded directly into the OS: Home, Projects, Skills, Contact.

---

## Tech Stack

| Tool | Role |
|------|------|
| React 18 | UI components and state |
| Vite 5 | Dev server + builds |
| Tailwind CSS 3 | Styling |
| HTML5 Canvas | Entire Paint app |
| Press Start 2P + VT323 | Pixel fonts (Google Fonts) |

Zero runtime dependencies beyond React itself. No UI library, no animation framework, no drag-and-drop package.

---

## Getting Started

```bash
npm install
npm run dev
# → http://localhost:5173
```

```bash
npm run build     # output to /dist
npm run preview   # test the production build
```

Node 18+ required.

---

## How It Actually Works

**Dragging** — On `mousedown` on a title bar, the component records `cursor - window.topLeft` as an offset. On every `mousemove` it applies that offset to get the new position. Listeners go on `window` (not the element), so moving the mouse outside the window boundary still tracks cleanly.

**Resizing** — Same pattern on the SE corner handle. Snapshots initial dimensions + cursor, then diffs on move. Min size is enforced so windows can't collapse.

**z-index stacking** — `useWindowManager` keeps a single `topZ` counter. Every `focus` call does `topZ + 1`. No sorting, no recalculation.

**App routing** — `App.jsx` has a `renderApp(appId)` switch. Each app is a self-contained component; they share no state unless they explicitly need to.

---

## Project Structure

```
src/
├── main.jsx
├── App.jsx                   # Boot screen, OS shell, window rendering
├── index.css                 # All pixel styles: borders, buttons, window chrome
│
├── hooks/
│   └── useWindowManager.js   # Single hook: all window state + actions
│
├── components/
│   ├── Window.jsx            # Draggable, resizable frame
│   ├── Taskbar.jsx           # Start menu, window list, clock
│   └── Desktop.jsx           # Icon grid, wallpaper, right-click menu
│
└── apps/
    ├── Paint.jsx
    ├── Terminal.jsx
    ├── Minesweeper.jsx
    ├── FileExplorer.jsx
    ├── MediaPlayer.jsx
    ├── Calculator.jsx
    ├── Notepad.jsx
    ├── Settings.jsx
    ├── Portfolio.jsx
    └── About.jsx
```

---

## Terminal Commands

```
help       about      neofetch   ls         pwd
whoami     date       echo       cat        clear
skills     projects   contact    joke       matrix
```

---

## Standalone Build

`public/PixelOS98-standalone.html` — the entire app bundled into a single HTML file. Open it in any browser, no server needed. Good for sharing.

---

## Key Things Worth Noting

- The window manager is ~80 lines of React state. No libraries, no magic.
- MS Paint has 7 tools including flood fill, all on raw Canvas API
- 5 wallpapers included, switching is live (saved to localStorage)
- Designed for desktop. Mobile isn't the focus and the project doesn't pretend otherwise.

---

## Author

3rd-year BTech CSE student. Built this to actually understand how browser pointer events work, how React state scales, and how you'd architect something with multiple independent "processes" sharing a common shell.

Fork it, use the window manager in your own project, or just play Minesweeper.

---

## License

MIT.
