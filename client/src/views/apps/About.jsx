// apps/About.jsx
import React, { useState } from 'react'
import { useOs } from '../../controllers/OsContext'
import { DESKTOP_APPS } from '../../constants/apps'
import PixelIcon from '../components/PixelIcon'

function formatUptime(seconds) {
  const sec = Math.max(0, Number(seconds) || 0)
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  if (h > 0) return `${h}h ${m}m ${s}s`
  if (m > 0) return `${m}m ${s}s`
  return `${s}s`
}

export default function About() {
  const {
    telemetry,
    socketStatus,
    onlineCount,
    systemLogs,
    refreshTelemetry,
    refreshLogs,
    openApp,
    playSfx,
  } = useOs()

  const [tab, setTab] = useState('general')
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = async () => {
    setRefreshing(true)
    playSfx('click')
    try {
      await Promise.all([refreshTelemetry(), refreshLogs(25)])
    } finally {
      setRefreshing(false)
    }
  }

  const dbMode = telemetry?.dbMode || 'connecting'
  const uptimeSeconds = telemetry?.uptimeSeconds ?? telemetry?.uptime ?? 0
  const heapUsedMb = telemetry?.memoryUsage?.heapUsedMb
  const counts = telemetry?.counts || {}

  const TABS = [
    { id: 'general', label: 'General', icon: 'about' },
    { id: 'apps', label: 'Installed Apps', icon: 'computer' },
    { id: 'logs', label: 'System Logs', icon: 'terminal' },
  ]

  return (
    <div
      className="h-full flex flex-col"
      style={{ background: 'var(--os-surface)', color: 'var(--os-text)' }}
    >
      {/* Win98 System Properties Tab Bar */}
      <div
        className="flex gap-1 px-2 pt-2"
        style={{ borderBottom: '2px solid var(--os-border-dark)' }}
      >
        {TABS.map((t) => {
          const active = tab === t.id
          return (
            <button
              key={t.id}
              type="button"
              className="inline-flex items-center gap-1.5"
              style={{
                fontFamily: "'Press Start 2P', monospace",
                fontSize: 7,
                padding: '5px 9px',
                background: active ? 'var(--os-surface)' : 'var(--os-surface-active)',
                color: 'var(--os-text)',
                borderTop: `2px solid ${active ? 'var(--os-border-light)' : 'var(--os-border-dark)'}`,
                borderLeft: `2px solid ${active ? 'var(--os-border-light)' : 'var(--os-border-dark)'}`,
                borderRight: `2px solid ${active ? 'var(--os-border-black)' : 'var(--os-border-dark)'}`,
                borderBottom: 'none',
                position: 'relative',
                bottom: active ? -2 : 0,
                cursor: 'pointer',
              }}
              onClick={() => {
                playSfx('click')
                setTab(t.id)
              }}
            >
              <PixelIcon name={t.icon} size={12} />
              <span>{t.label}</span>
            </button>
          )
        })}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-auto p-3 flex flex-col gap-3">
        {tab === 'general' && (
          <>
            {/* System Banner */}
            <div
              className="pixel-border-out p-3 flex items-center justify-between gap-3 flex-wrap"
              style={{ background: 'var(--os-surface-alt)' }}
            >
              <div className="flex items-center gap-3">
                <div className="pixel-border-in p-1.5" style={{ background: 'var(--os-input-bg)' }}>
                  <PixelIcon name="pixelos_logo" size={48} />
                </div>
                <div>
                  <div
                    style={{
                      fontFamily: "'Press Start 2P', monospace",
                      fontSize: 12,
                      color: 'var(--os-accent)',
                    }}
                  >
                    PixelOS 98
                  </div>
                  <div style={{ fontFamily: "'VT323', monospace", fontSize: 18, marginTop: 2 }}>
                    System Properties • Version 2.0.0 (MERN + MVC)
                  </div>
                  <div
                    style={{
                      fontFamily: "'Press Start 2P', monospace",
                      fontSize: 6.5,
                      color: 'var(--os-text-muted)',
                      marginTop: 2,
                    }}
                  >
                    7th Semester BTech CSE Capstone Showcase
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="pixel-btn"
                onClick={handleRefresh}
                disabled={refreshing}
              >
                <PixelIcon name="refresh" size={12} />
                {refreshing ? 'Syncing...' : 'Refresh'}
              </button>
            </div>

            {/* Live MERN Telemetry Grid */}
            <div className="pixel-border-out p-2.5" style={{ background: 'var(--os-surface-alt)' }}>
              <div
                className="flex items-center gap-2 mb-2"
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7.5 }}
              >
                <PixelIcon name="network" size={14} />
                <span>Live MERN & Socket.IO Telemetry</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="pixel-border-in p-2" style={{ background: 'var(--os-input-bg)' }}>
                  <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 6.5, color: 'var(--os-text-muted)' }}>
                    Database Mode
                  </div>
                  <div className="flex items-center gap-1.5 mt-1" style={{ fontFamily: "'VT323', monospace", fontSize: 18 }}>
                    <PixelIcon name="drive" size={14} />
                    <span>{dbMode === 'mongodb' ? 'MongoDB (Mongoose)' : dbMode}</span>
                  </div>
                </div>

                <div className="pixel-border-in p-2" style={{ background: 'var(--os-input-bg)' }}>
                  <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 6.5, color: 'var(--os-text-muted)' }}>
                    Socket.IO / Presence
                  </div>
                  <div className="flex items-center gap-1.5 mt-1" style={{ fontFamily: "'VT323', monospace", fontSize: 18 }}>
                    <PixelIcon name="visitors" size={14} />
                    <span>
                      {socketStatus} ({onlineCount} online)
                    </span>
                  </div>
                </div>

                <div className="pixel-border-in p-2" style={{ background: 'var(--os-input-bg)' }}>
                  <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 6.5, color: 'var(--os-text-muted)' }}>
                    Server Runtime
                  </div>
                  <div style={{ fontFamily: "'VT323', monospace", fontSize: 17, marginTop: 2 }}>
                    {telemetry?.nodeVersion || 'Node.js'} • Up {formatUptime(uptimeSeconds)}
                    {heapUsedMb !== undefined ? ` • ${heapUsedMb} MB heap` : ''}
                  </div>
                </div>

                <div className="pixel-border-in p-2" style={{ background: 'var(--os-input-bg)' }}>
                  <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 6.5, color: 'var(--os-text-muted)' }}>
                    Persisted Records
                  </div>
                  <div style={{ fontFamily: "'VT323', monospace", fontSize: 17, marginTop: 2 }}>
                    VFS: {counts.activeVfsNodes ?? '—'} • Msgs: {counts.messages ?? '—'} • Scores:{' '}
                    {counts.highScores ?? '—'}
                  </div>
                </div>
              </div>
            </div>

            {/* MVC Architecture Overview */}
            <div className="pixel-border-out p-2.5" style={{ background: 'var(--os-surface-alt)' }}>
              <div
                className="flex items-center gap-2 mb-2"
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7.5 }}
              >
                <PixelIcon name="file_code" size={14} />
                <span>MVC Architecture Overview</span>
              </div>

              <div className="flex flex-col gap-1.5">
                {[
                  {
                    layer: 'Models',
                    detail:
                      'Mongoose schemas (VfsNode, PortfolioProfile, Message, OsSettings, HighScore, SystemEvent) + JSON offline fallback store & client domain models.',
                  },
                  {
                    layer: 'Views',
                    detail:
                      'React 18 + Tailwind Win98 desktop chrome, 16×16 integer-grid SVG PixelIcons, and 10 interactive desktop apps.',
                  },
                  {
                    layer: 'Controllers',
                    detail:
                      'Express REST endpoints (/api/*), Socket.IO real-time event hub, plus OsContext, useWindowManager, useVfsController, and usePaintHistory.',
                  },
                ].map((row) => (
                  <div
                    key={row.layer}
                    className="pixel-border-in p-2"
                    style={{ background: 'var(--os-input-bg)' }}
                  >
                    <span
                      className="pixel-badge mr-2"
                      style={{ verticalAlign: 'middle' }}
                    >
                      {row.layer}
                    </span>
                    <span style={{ fontFamily: "'VT323', monospace", fontSize: 16 }}>
                      {row.detail}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'apps' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {DESKTOP_APPS.map((app) => (
              <button
                key={app.id}
                type="button"
                className="pixel-border-out p-2.5 flex items-center gap-3 text-left cursor-pointer"
                style={{ background: 'var(--os-surface-alt)', color: 'var(--os-text)' }}
                onClick={() => {
                  playSfx('click')
                  openApp?.(app.id)
                }}
              >
                <PixelIcon name={app.iconName} size={24} />
                <div className="min-w-0 flex-1">
                  <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7.5 }}>
                    {app.title}
                  </div>
                  <div
                    style={{
                      fontFamily: "'VT323', monospace",
                      fontSize: 15,
                      color: 'var(--os-text-muted)',
                    }}
                  >
                    Click to launch ({app.id})
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {tab === 'logs' && (
          <div className="flex flex-col gap-2 h-full">
            <div className="flex items-center justify-between">
              <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7.5 }}>
                Recent Kernel & Socket Events ({systemLogs.length})
              </span>
              <button
                type="button"
                className="pixel-btn"
                onClick={handleRefresh}
                disabled={refreshing}
              >
                <PixelIcon name="refresh" size={12} />
                Refresh
              </button>
            </div>
            <div
              className="pixel-border-in flex-1 overflow-auto p-2"
              style={{ background: '#0b0e14', color: '#00ff88', fontFamily: "'VT323', monospace", fontSize: 15 }}
            >
              {systemLogs.length === 0 ? (
                <div>No system events recorded yet.</div>
              ) : (
                systemLogs.map((ev, idx) => (
                  <div key={ev._id || idx} style={{ borderBottom: '1px solid #1e293b', padding: '2px 0' }}>
                    <span style={{ color: '#38bdf8' }}>
                      [{ev.createdAt ? new Date(ev.createdAt).toLocaleTimeString() : '--:--'}]
                    </span>{' '}
                    <span style={{ color: '#facc15' }}>{ev.type || 'EVENT'}</span> — {ev.message}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
