// components/Taskbar.jsx
// Win98 Taskbar: Start menu (with Restart / Shut Down), open windows, sound toggle, unread badge, live telemetry popover, and clock
import React, { useState, useEffect, useRef } from 'react'
import { APPS, APP_ICON_NAMES, START_MENU_ITEMS } from '../../constants/apps'
import { Z } from '../../constants/zIndex'
import { useOs } from '../../controllers/OsContext'
import { PixelIcon, PixelLogo } from './PixelIcon'

function Clock() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const pad = (n) => String(n).padStart(2, '0')
  const h = now.getHours()
  const h12 = h % 12 || 12
  const ampm = h >= 12 ? 'PM' : 'AM'

  return (
    <div
      className="pixel-border-in px-2 h-7 flex items-center"
      title={now.toLocaleString()}
    >
      <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8 }}>
        {pad(h12)}:{pad(now.getMinutes())} {ampm}
      </span>
    </div>
  )
}

function getLedColor(socketStatus) {
  if (socketStatus === 'connected') return '#00ff88'
  if (socketStatus === 'connecting' || socketStatus === 'reconnecting') return '#f8f878'
  return '#d82800'
}

function formatLogTime(ts) {
  if (!ts) return ''
  try {
    return new Date(ts).toLocaleTimeString([], { hour12: false })
  } catch {
    return ''
  }
}

export default function Taskbar({
  windows,
  onOpenWindow,
  onFocusWindow,
  onMinimizeWindow,
  activeWindowId,
}) {
  const {
    soundMuted,
    toggleMute,
    playSfx,
    unreadCount,
    onlineCount,
    activeSockets,
    socketStatus,
    telemetry,
    systemLogs,
    refreshTelemetry,
    refreshLogs,
    restartOs,
    shutdownOs,
  } = useOs()

  const [startOpen, setStartOpen] = useState(false)
  const [telemetryOpen, setTelemetryOpen] = useState(false)

  const startRef = useRef(null)
  const telemetryRef = useRef(null)

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (startRef.current && !startRef.current.contains(e.target)) {
        setStartOpen(false)
      }
      if (telemetryRef.current && !telemetryRef.current.contains(e.target)) {
        setTelemetryOpen(false)
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setStartOpen(false)
        setTelemetryOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const launchApp = (appId, launchProps = null) => {
    setStartOpen(false)
    setTelemetryOpen(false)
    playSfx('click')
    onOpenWindow(appId, launchProps)
  }

  const handleToggleTelemetry = () => {
    setStartOpen(false)
    const next = !telemetryOpen
    setTelemetryOpen(next)
    playSfx('click')
    if (next) {
      refreshTelemetry()
      refreshLogs(15)
    }
  }

  const handleRestart = () => {
    setStartOpen(false)
    playSfx('click')
    restartOs()
  }

  const handleShutdown = () => {
    setStartOpen(false)
    shutdownOs()
  }

  const ledColor = getLedColor(socketStatus)
  const recentLogs = Array.isArray(systemLogs) ? systemLogs.slice(0, 12) : []

  return (
    <div
      className="taskbar select-none"
      style={{ zIndex: Z.TASKBAR }}
      onContextMenu={(e) => e.stopPropagation()}
    >
      {/* Start button + Start menu */}
      <div ref={startRef} className="relative flex-shrink-0">
        <button
          type="button"
          className={`start-btn ${startOpen ? 'active' : ''}`}
          onClick={() => {
            setTelemetryOpen(false)
            setStartOpen((v) => !v)
            playSfx('click')
          }}
          aria-expanded={startOpen}
          aria-haspopup="menu"
        >
          <PixelLogo variant="start" size={16} />
          <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, fontWeight: 'bold' }}>
            Start
          </span>
        </button>

        {startOpen && (
          <div
            role="menu"
            aria-label="Start Menu"
            className="absolute bottom-full left-0 dropdown-menu mb-1"
            style={{ width: 228, zIndex: Z.START_MENU }}
          >
            {/* Win98 Start Header */}
            <div
              className="py-2 px-3 flex items-center gap-2"
              style={{
                background: 'linear-gradient(180deg, var(--os-title-active-from, #000080), var(--os-title-active-to, #1084d0))',
                color: 'var(--os-title-text, #ffffff)',
                minHeight: 54,
              }}
            >
              <PixelLogo size={32} variant="logo" />
              <div>
                <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9 }}>
                  PixelOS 98
                </div>
                <div className="opacity-80 mt-1" style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 6 }}>
                  MERN + MVC v2.0
                </div>
              </div>
            </div>

            {START_MENU_ITEMS.map((item, i) =>
              item.divider ? (
                <div key={`div-${i}`} className="dropdown-divider" />
              ) : (
                <button
                  key={item.appId}
                  type="button"
                  role="menuitem"
                  className="dropdown-item w-full text-left border-0 bg-transparent"
                  onClick={() => launchApp(item.appId)}
                >
                  <PixelIcon name={item.iconName} size={16} />
                  <span>{item.label}</span>
                </button>
              )
            )}

            <div className="dropdown-divider" />

            <button
              type="button"
              role="menuitem"
              className="dropdown-item w-full text-left border-0 bg-transparent"
              onClick={handleRestart}
            >
              <PixelIcon name="restart" size={16} />
              <span>Restart</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="dropdown-item w-full text-left border-0 bg-transparent"
              onClick={handleShutdown}
            >
              <PixelIcon name="shutdown" size={16} />
              <span>Shut Down...</span>
            </button>
          </div>
        )}
      </div>

      <div className="pixel-border-in w-px self-stretch mx-1" />

      {/* Open window taskbar buttons */}
      <div className="flex gap-1 flex-1 overflow-x-auto">
        {windows.map((w) => {
          const isActive = activeWindowId === w.id && !w.minimized
          return (
            <button
              key={w.id}
              type="button"
              className={`taskbar-item ${isActive ? 'active' : ''}`}
              onClick={() => {
                playSfx('click')
                if (isActive) {
                  onMinimizeWindow(w.id)
                } else {
                  onFocusWindow(w.id)
                }
              }}
              title={w.title}
            >
              <PixelIcon name={APP_ICON_NAMES[w.appId] || 'computer'} size={16} />
              <span className="truncate">{w.title}</span>
            </button>
          )
        })}
      </div>

      {/* System Tray */}
      <div className="pixel-border-in flex items-center gap-2 px-2 h-7 ml-1 flex-shrink-0">
        {/* Unread Messages -> Portfolio */}
        <button
          type="button"
          className="flex items-center gap-1 border-0 bg-transparent p-0 cursor-pointer"
          onClick={() => launchApp(APPS.PORTFOLIO, { tab: 'inbox' })}
          title={
            unreadCount > 0
              ? `${unreadCount} unread message(s) — Open Portfolio`
              : 'Messages & Portfolio'
          }
          aria-label="Open Portfolio messages"
        >
          <PixelIcon name={unreadCount > 0 ? 'mail_unread' : 'mail'} size={16} />
          {unreadCount > 0 && <span className="pixel-badge">{unreadCount}</span>}
        </button>

        {/* Sound Mute Toggle */}
        <button
          type="button"
          className="flex items-center border-0 bg-transparent p-0 cursor-pointer"
          onClick={toggleMute}
          title={soundMuted ? 'Sound Muted (click to unmute)' : 'Sound On (click to mute)'}
          aria-label={soundMuted ? 'Unmute sound' : 'Mute sound'}
        >
          <PixelIcon name={soundMuted ? 'sound_off' : 'sound_on'} size={16} />
        </button>

        {/* Live Visitors + Socket LED + Telemetry Popover */}
        <div ref={telemetryRef} className="relative flex items-center">
          <button
            type="button"
            className="flex items-center gap-1 border-0 bg-transparent p-0 cursor-pointer"
            onClick={handleToggleTelemetry}
            title={`Socket: ${socketStatus} | Online: ${onlineCount} | DB: ${telemetry?.dbMode || 'unknown'}`}
            aria-expanded={telemetryOpen}
            aria-label="System telemetry and logs"
          >
            <span
              aria-hidden="true"
              style={{
                width: 8,
                height: 8,
                display: 'inline-block',
                backgroundColor: ledColor,
                border: '1px solid #000000',
              }}
            />
            <PixelIcon name="visitors" size={16} />
            <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7 }}>
              {onlineCount}
            </span>
          </button>

          {telemetryOpen && (
            <div
              className="window-chrome absolute bottom-full right-0 mb-2 flex flex-col"
              style={{ width: 310, zIndex: Z.TRAY_POPOVER }}
              role="dialog"
              aria-label="System Telemetry"
            >
              <div className="title-bar" style={{ cursor: 'default' }}>
                <PixelIcon name="network" size={16} />
                <span className="flex-1 truncate text-[8px]">System Telemetry</span>
                <button
                  type="button"
                  className="title-bar-btn"
                  onClick={() => {
                    refreshTelemetry()
                    refreshLogs(15)
                  }}
                  title="Refresh telemetry"
                  aria-label="Refresh telemetry"
                >
                  <PixelIcon name="refresh" size={12} />
                </button>
                <button
                  type="button"
                  className="title-bar-btn"
                  onClick={() => setTelemetryOpen(false)}
                  title="Close telemetry"
                  aria-label="Close telemetry"
                >
                  <PixelIcon name="close" size={12} />
                </button>
              </div>

              <div className="window-body p-2 flex flex-col gap-2 text-[7px]">
                <div className="pixel-border-in p-2 grid grid-cols-2 gap-y-1.5 gap-x-2">
                  <div className="flex items-center gap-1">
                    <span
                      style={{
                        width: 7,
                        height: 7,
                        display: 'inline-block',
                        backgroundColor: ledColor,
                        border: '1px solid #000000',
                      }}
                    />
                    <span>Socket:</span>
                  </div>
                  <div className="truncate font-bold uppercase">{socketStatus}</div>

                  <div>Online Visitors:</div>
                  <div className="font-bold">
                    {onlineCount} ({activeSockets || onlineCount} ws)
                  </div>

                  <div>Database Mode:</div>
                  <div className="truncate font-bold">{telemetry?.dbMode || 'unknown'}</div>

                  <div>API Status:</div>
                  <div className="truncate font-bold uppercase">{telemetry?.status || 'ok'}</div>
                </div>

                <div>
                  <div className="mb-1 opacity-80" style={{ fontSize: 7 }}>
                    Recent System Logs ({recentLogs.length})
                  </div>
                  <div
                    className="pixel-border-in p-1.5 overflow-y-auto font-mono"
                    style={{
                      maxHeight: 130,
                      background: '#000000',
                      color: '#00ff88',
                      fontSize: 13,
                      lineHeight: 1.25,
                    }}
                  >
                    {recentLogs.length === 0 ? (
                      <div style={{ color: '#808080' }}>No system events recorded yet.</div>
                    ) : (
                      recentLogs.map((log, idx) => (
                        <div key={log._id || log.id || idx} className="truncate">
                          [{formatLogTime(log.createdAt || log.timestamp)}] {log.type || 'SYS'}:{' '}
                          {log.message || ''}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <Clock />
      </div>
    </div>
  )
}
