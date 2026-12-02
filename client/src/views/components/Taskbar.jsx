// Taskbar — Start menu, open window buttons, system tray clock
import React, { useState, useEffect, useRef } from 'react'
import { APPS } from '../../controllers/useWindowManager'

const APP_ICONS = {
  [APPS.ABOUT]:         'ℹ️',
  [APPS.NOTEPAD]:       '📝',
  [APPS.PAINT]:         '🎨',
  [APPS.TERMINAL]:      '⬛',
  [APPS.MINESWEEPER]:   '💣',
  [APPS.MEDIA_PLAYER]:  '▶️',
  [APPS.FILE_EXPLORER]: '📁',
  [APPS.CALCULATOR]:    '🔢',
  [APPS.SETTINGS]:      '⚙️',
  [APPS.PORTFOLIO]:     '👤',
}

const START_ITEMS = [
  { label: 'My Portfolio',   appId: APPS.PORTFOLIO,     icon: '👤' },
  { label: 'File Explorer',  appId: APPS.FILE_EXPLORER, icon: '📁' },
  { label: 'Notepad',        appId: APPS.NOTEPAD,       icon: '📝' },
  { label: 'MS Paint',       appId: APPS.PAINT,         icon: '🎨' },
  { label: 'Terminal',       appId: APPS.TERMINAL,      icon: '⬛' },
  { label: 'Minesweeper',    appId: APPS.MINESWEEPER,   icon: '💣' },
  { label: 'Media Player',   appId: APPS.MEDIA_PLAYER,  icon: '▶️' },
  { label: 'Calculator',     appId: APPS.CALCULATOR,    icon: '🔢' },
  { label: 'Settings',       appId: APPS.SETTINGS,      icon: '⚙️' },
  { divider: true },
  { label: 'About PixelOS',  appId: APPS.ABOUT,         icon: 'ℹ️' },
]

function Clock() {
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  const pad  = n  => String(n).padStart(2, '0')
  const h    = now.getHours()
  const h12  = h % 12 || 12
  const ampm = h >= 12 ? 'PM' : 'AM'

  return (
    <div className="pixel-border-in px-2 h-7 flex items-center" title={now.toDateString()}>
      <span style={{ fontFamily: "'Press Start 2P'", fontSize: 8 }}>
        {pad(h12)}:{pad(now.getMinutes())} {ampm}
      </span>
    </div>
  )
}

export default function Taskbar({ windows, onOpenWindow, onFocusWindow, onMinimizeWindow, activeWindowId }) {
  const [startOpen, setStartOpen] = useState(false)
  const startRef = useRef(null)

  useEffect(() => {
    const close = (e) => {
      if (startRef.current && !startRef.current.contains(e.target)) setStartOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const openApp = (appId) => {
    setStartOpen(false)
    onOpenWindow(appId)
  }

  return (
    <div className="taskbar" style={{ userSelect: 'none' }}>
      {/* Start button + menu */}
      <div ref={startRef} className="relative flex-shrink-0">
        <button
          className={`start-btn ${startOpen ? 'active' : ''}`}
          onClick={() => setStartOpen(v => !v)}
        >
          <span className="text-base">🪟</span>
          <span style={{ fontFamily: "'Press Start 2P'", fontSize: 10, fontWeight: 'bold' }}>Start</span>
        </button>

        {startOpen && (
          <div className="absolute bottom-full left-0 dropdown-menu" style={{ width: 220, zIndex: 9999 }}>
            {/* Menu header */}
            <div
              className="py-2 px-3 flex items-end gap-2"
              style={{ background: 'linear-gradient(180deg, #000080, #1084d0)', minHeight: 60 }}
            >
              <span className="text-white text-2xl">🪟</span>
              <div>
                <div className="text-white" style={{ fontFamily: "'Press Start 2P'", fontSize: 9 }}>PixelOS 98</div>
                <div className="text-blue-200" style={{ fontFamily: "'Press Start 2P'", fontSize: 7 }}>v1.0.0</div>
              </div>
            </div>

            {START_ITEMS.map((item, i) =>
              item.divider ? (
                <div key={i} className="dropdown-divider" />
              ) : (
                <div key={item.appId} className="dropdown-item" onClick={() => openApp(item.appId)}>
                  <span className="w-5 text-center">{item.icon}</span>
                  <span>{item.label}</span>
                </div>
              )
            )}
          </div>
        )}
      </div>

      <div className="pixel-border-in w-px self-stretch mx-1" />

      {/* Open window buttons */}
      <div className="flex gap-1 flex-1 overflow-x-auto">
        {windows.map(w => {
          const isActive = activeWindowId === w.id && !w.minimized
          return (
            <button
              key={w.id}
              className={`taskbar-item ${isActive ? 'active' : ''}`}
              onClick={() => {
                if (isActive) {
                  onMinimizeWindow(w.id)
                } else {
                  onFocusWindow(w.id)
                  if (w.minimized) onMinimizeWindow(w.id)
                }
              }}
            >
              <span>{APP_ICONS[w.appId] || '🖥️'}</span>
              <span className="truncate">{w.title}</span>
            </button>
          )
        })}
      </div>

      {/* System tray */}
      <div className="pixel-border-in flex items-center gap-2 px-2 h-7 ml-1 flex-shrink-0">
        <span className="text-sm">🔊</span>
        <span className="text-sm">📶</span>
        <Clock />
      </div>
    </div>
  )
}
