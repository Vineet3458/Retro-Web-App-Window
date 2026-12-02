// components/BootScreen.jsx
// Retro BIOS / PixelOS 98 boot screen with live /api/health, dbMode, Socket.IO check, and skip support
import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Z } from '../../constants/zIndex'
import { systemApi } from '../../services/systemApi'
import { useOs } from '../../controllers/OsContext'
import { PixelIcon, PixelLogo } from './PixelIcon'

export default function BootScreen({ onDone }) {
  const {
    settings,
    telemetry,
    socketStatus,
    completeBoot,
    refreshTelemetry,
  } = useOs()

  const [step, setStep] = useState(0)
  const [progress, setProgress] = useState(0)
  const [dots, setDots] = useState('')
  const [healthState, setHealthState] = useState({
    checked: false,
    ok: false,
    dbMode: telemetry?.dbMode || 'checking...',
  })

  const completedRef = useRef(false)

  const finishBoot = useCallback(() => {
    if (completedRef.current) return
    completedRef.current = true
    if (typeof onDone === 'function') {
      onDone()
    } else {
      completeBoot()
    }
  }, [onDone, completeBoot])

  // Respect user setting to skip boot screen
  useEffect(() => {
    if (settings?.skipBoot) {
      finishBoot()
    }
  }, [settings?.skipBoot, finishBoot])

  // Real /api/health probe during boot
  useEffect(() => {
    let cancelled = false
    async function probeHealth() {
      try {
        const res = await systemApi.getHealth()
        if (cancelled) return
        setHealthState({
          checked: true,
          ok: true,
          dbMode: res?.dbMode || telemetry?.dbMode || 'connected',
        })
        refreshTelemetry()
      } catch {
        if (cancelled) return
        setHealthState({
          checked: true,
          ok: false,
          dbMode: telemetry?.dbMode && telemetry.dbMode !== 'connecting' ? telemetry.dbMode : 'offline-fallback',
        })
      }
    }
    probeHealth()
    return () => {
      cancelled = true
    }
  }, [refreshTelemetry, telemetry?.dbMode])

  const effectiveDbMode =
    telemetry?.dbMode && telemetry.dbMode !== 'connecting'
      ? telemetry.dbMode
      : healthState.dbMode

  const bootSteps = [
    'PixelBIOS v2.98 — PixelCorp System Firmware',
    'Memory test: 65536 KB Extended OK',
    `API Health (/api/health): ${
      healthState.checked ? (healthState.ok ? '200 OK' : 'Offline Fallback') : 'Probing'
    }`,
    `Database Engine (dbMode): ${effectiveDbMode}`,
    `Socket.IO Realtime Bus: ${socketStatus}`,
    'Initializing Window Manager & Virtual File System...',
    'Welcome to PixelOS 98!',
  ]

  useEffect(() => {
    let stepIdx = 0
    const stepTimer = window.setInterval(() => {
      stepIdx += 1
      setStep((prev) => Math.min(stepIdx, 6))
      if (stepIdx >= 6) {
        window.clearInterval(stepTimer)
        window.setTimeout(() => {
          finishBoot()
        }, 550)
      }
    }, 320)

    const progTimer = window.setInterval(() => {
      setProgress((p) => Math.min(p + 4, 100))
    }, 65)

    const dotsTimer = window.setInterval(() => {
      setDots((d) => (d.length >= 3 ? '' : `${d}.`))
    }, 320)

    return () => {
      window.clearInterval(stepTimer)
      window.clearInterval(progTimer)
      window.clearInterval(dotsTimer)
    }
  }, [finishBoot])

  // Allow any key press to skip boot
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      e.preventDefault()
      finishBoot()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [finishBoot])

  const socketLabel =
    socketStatus === 'connected'
      ? 'CONNECTED'
      : socketStatus === 'connecting' || socketStatus === 'reconnecting'
      ? 'CONNECTING'
      : 'OFFLINE'

  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center p-4 scanlines cursor-pointer"
      style={{ background: '#000000', zIndex: Z.BOOT_SCREEN }}
      onClick={finishBoot}
      role="dialog"
      aria-label="PixelOS 98 Boot Screen"
    >
      <div className="relative z-10 flex flex-col items-center gap-5 w-full" style={{ maxWidth: 520 }}>
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center gap-2">
          <PixelLogo size={48} variant="logo" />
          <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 22, color: '#00aaff' }}>
            PixelOS 98
          </div>
          <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#66aacc' }}>
            BTech Final Year Project — MERN + MVC Desktop
          </div>
        </div>

        {/* Live Health / DB / Socket Indicators */}
        <div
          className="w-full grid grid-cols-3 gap-2 p-2"
          style={{ background: '#041208', border: '2px solid #004400' }}
        >
          <div className="flex items-center gap-2 text-[8px]" style={{ color: healthState.ok ? '#00ff88' : '#f8f878' }}>
            <PixelIcon name={healthState.ok ? 'check' : 'info'} size={16} />
            <span className="truncate">
              API: {healthState.checked ? (healthState.ok ? 'OK' : 'LOCAL') : 'WAIT'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[8px]" style={{ color: '#00eaff' }}>
            <PixelIcon name="drive" size={16} />
            <span className="truncate">DB: {effectiveDbMode}</span>
          </div>
          <div
            className="flex items-center gap-2 text-[8px]"
            style={{ color: socketStatus === 'connected' ? '#00ff88' : '#f8f878' }}
          >
            <PixelIcon name="network" size={16} />
            <span className="truncate">WS: {socketLabel}</span>
          </div>
        </div>

        {/* BIOS Boot Log */}
        <div
          className="w-full overflow-y-auto"
          style={{
            background: '#000000',
            border: '2px solid #004400',
            padding: 12,
            height: 156,
          }}
        >
          {bootSteps.slice(0, step + 1).map((line, i) => (
            <div
              key={i}
              style={{
                fontFamily: "'VT323', monospace",
                fontSize: 18,
                color: i === step ? '#00ff00' : '#008800',
                lineHeight: 1.45,
              }}
            >
              {'>'} {line}
              {i === step ? dots : ' [OK]'}
            </div>
          ))}
        </div>

        {/* Progress Bar */}
        <div className="w-full">
          <div
            style={{
              width: '100%',
              height: 20,
              background: '#001a00',
              border: '2px solid #004400',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${progress}%`,
                background:
                  'repeating-linear-gradient(90deg, #003300, #003300 8px, #00aa00 8px, #00aa00 16px)',
                transition: 'width 0.1s',
              }}
            />
          </div>
          <div className="flex items-center justify-between mt-2">
            <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#448844' }}>
              Click anywhere or press any key to skip
            </span>
            <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#00aa00' }}>
              {progress}%
            </span>
          </div>
        </div>

        {/* Skip Boot Button */}
        <div className="w-full flex items-center justify-between">
          <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#555555' }}>
            © 1998–2025 PixelCorp
          </span>
          <button
            type="button"
            className="pixel-btn"
            onClick={(e) => {
              e.stopPropagation()
              finishBoot()
            }}
          >
            <PixelIcon name="forward" size={16} />
            <span>Skip Boot</span>
          </button>
        </div>
      </div>
    </div>
  )
}
