// apps/Settings.jsx
import React, { useState, useEffect, useMemo } from 'react'
import { useOs } from '../../controllers/OsContext'
import {
  IMAGE_WALLPAPERS,
  SOLID_WALLPAPERS,
  getWallpaperById,
  getWallpaperStyle,
} from '../../constants/wallpapers'
import { THEMES, getThemeById } from '../../constants/themes'
import { DEFAULT_OS_SETTINGS, normalizeOsSettings } from '../../models/portfolioModel'
import { audioEngine } from '../../services/audioEngine'
import PixelIcon from '../components/PixelIcon'

const SOUND_EVENTS = [
  { key: 'startup', label: 'Startup' },
  { key: 'click', label: 'Click' },
  { key: 'error', label: 'Error' },
  { key: 'notify', label: 'Notification' },
  { key: 'minimize', label: 'Minimize' },
]

const SOUND_OPTIONS = [
  { value: '', label: '(None)' },
  { value: 'chime.wav', label: 'chime.wav' },
  { value: 'click.wav', label: 'click.wav' },
  { value: 'beep.wav', label: 'beep.wav' },
  { value: 'tada.wav', label: 'tada.wav' },
  { value: 'swoosh.wav', label: 'swoosh.wav' },
]

export default function Settings({ onClose, onWallpaperChange }) {
  const {
    settings,
    updateSettings,
    resetSettings,
    telemetry,
    socketStatus,
    onlineCount,
    pushToast,
    openApp,
  } = useOs()

  const [tab, setTab] = useState('display')
  const [draft, setDraft] = useState(() => normalizeOsSettings(settings))
  const [isDirty, setIsDirty] = useState(false)
  const [saving, setSaving] = useState(false)

  // Keep draft synced when settings hydrate or arrive via Socket.IO unless user has local edits
  useEffect(() => {
    if (!isDirty) {
      setDraft(normalizeOsSettings(settings))
    }
  }, [settings, isDirty])

  const selectedWallpaper = useMemo(
    () => getWallpaperById(draft.wallpaperId),
    [draft.wallpaperId]
  )
  const previewWallpaperStyle = useMemo(
    () => getWallpaperStyle(selectedWallpaper),
    [selectedWallpaper]
  )
  const selectedTheme = useMemo(() => getThemeById(draft.theme), [draft.theme])

  const updateDraft = (patch) => {
    setIsDirty(true)
    setDraft((prev) =>
      normalizeOsSettings({
        ...prev,
        ...patch,
        soundScheme: {
          ...prev.soundScheme,
          ...(patch.soundScheme || {}),
        },
      })
    )
  }

  const handleApply = async () => {
    setSaving(true)
    try {
      const payload = {
        wallpaperId: draft.wallpaperId,
        theme: draft.theme,
        crtScanlines: Boolean(draft.crtScanlines),
        animations: Boolean(draft.animations),
        soundEnabled: Boolean(draft.soundEnabled),
        skipBoot: Boolean(draft.skipBoot),
        soundScheme: { ...draft.soundScheme },
      }
      const saved = await updateSettings(payload)
      onWallpaperChange?.(selectedWallpaper.src || selectedWallpaper.color)
      setDraft(normalizeOsSettings(saved || payload))
      setIsDirty(false)
      audioEngine.playSfx('click')
      pushToast({
        title: 'Settings Saved',
        message: `Theme: ${selectedTheme.label} • Wallpaper: ${selectedWallpaper.label}`,
        iconName: 'settings',
      })
      return true
    } catch (err) {
      audioEngine.playSfx('error')
      pushToast({
        title: 'Save Failed',
        message: err?.message || 'Unable to persist settings.',
        type: 'error',
        iconName: 'error',
      })
      return false
    } finally {
      setSaving(false)
    }
  }

  const handleOk = async () => {
    if (isDirty) {
      const ok = await handleApply()
      if (!ok) return
    } else {
      audioEngine.playSfx('click')
    }
    onClose?.()
  }

  const handleCancel = () => {
    audioEngine.playSfx('click')
    setDraft(normalizeOsSettings(settings))
    setIsDirty(false)
    onClose?.()
  }

  const handleResetDefaults = async () => {
    setSaving(true)
    try {
      const reset = await resetSettings()
      const normalized = normalizeOsSettings(reset || DEFAULT_OS_SETTINGS)
      setDraft(normalized)
      setIsDirty(false)
      const wp = getWallpaperById(normalized.wallpaperId)
      onWallpaperChange?.(wp.src || wp.color)
      audioEngine.playSfx('notify', { force: true })
      pushToast({
        title: 'Defaults Restored',
        message: 'OS settings reset to factory Win98 defaults.',
        iconName: 'refresh',
      })
    } catch (err) {
      audioEngine.playSfx('error')
      pushToast({
        title: 'Reset Failed',
        message: err?.message || 'Unable to reset settings.',
        type: 'error',
        iconName: 'error',
      })
    } finally {
      setSaving(false)
    }
  }

  const TABS = [
    { id: 'display', label: 'Display & Themes', icon: 'settings' },
    { id: 'sound', label: 'Sounds', icon: 'sound_on' },
    { id: 'system', label: 'System', icon: 'computer' },
  ]

  const platformLabel =
    (typeof navigator !== 'undefined' && navigator.userAgentData?.platform) || 'Web'

  const screenLabel =
    typeof window !== 'undefined' && window.screen
      ? `${window.screen.width}×${window.screen.height}`
      : '1024×768'

  return (
    <div
      className="flex flex-col h-full"
      style={{ background: 'var(--os-surface)', color: 'var(--os-text)' }}
    >
      {/* Win98 Tabs */}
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
                audioEngine.playSfx('click')
                setTab(t.id)
              }}
            >
              <PixelIcon name={t.icon} size={12} />
              <span>{t.label}</span>
            </button>
          )
        })}
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-auto p-3">
        {tab === 'display' && (
          <div className="flex flex-col gap-3">
            {/* Live Monitor Preview */}
            <div className="flex items-center gap-3 pixel-border-out p-2.5" style={{ background: 'var(--os-surface-alt)' }}>
              <div
                className="pixel-border-in relative overflow-hidden flex-shrink-0"
                style={{
                  width: 128,
                  height: 84,
                  ...previewWallpaperStyle,
                }}
              >
                {draft.crtScanlines && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.22) 2px, rgba(0,0,0,0.22) 4px)',
                      pointerEvents: 'none',
                    }}
                  />
                )}
                {/* Mini window preview */}
                <div
                  style={{
                    position: 'absolute',
                    left: 16,
                    top: 14,
                    width: 78,
                    height: 44,
                    background: selectedTheme.swatch.surface,
                    border: '2px solid #000',
                    boxShadow: '1px 1px 0 #000',
                  }}
                >
                  <div
                    style={{
                      height: 11,
                      background: selectedTheme.swatch.title,
                      display: 'flex',
                      alignItems: 'center',
                      paddingLeft: 3,
                    }}
                  >
                    <span style={{ fontSize: 6, color: '#fff', fontFamily: "'VT323', monospace" }}>
                      PixelOS
                    </span>
                  </div>
                  <div
                    style={{
                      padding: 4,
                      fontSize: 8,
                      color: selectedTheme.swatch.text,
                      fontFamily: "'VT323', monospace",
                    }}
                  >
                    Preview
                  </div>
                </div>
                {/* Mini taskbar */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    height: 11,
                    background: selectedTheme.swatch.surface,
                    borderTop: '1px solid #fff',
                  }}
                />
              </div>

              <div className="flex-1 min-w-0">
                <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8 }}>
                  {selectedWallpaper.label}
                </div>
                <div
                  style={{
                    fontFamily: "'VT323', monospace",
                    fontSize: 16,
                    color: 'var(--os-text-muted)',
                    marginTop: 2,
                  }}
                >
                  Theme: {selectedTheme.label}
                </div>
                <div
                  style={{
                    fontFamily: "'VT323', monospace",
                    fontSize: 15,
                    color: 'var(--os-text-muted)',
                  }}
                >
                  CRT: {draft.crtScanlines ? 'On' : 'Off'} • Anim: {draft.animations ? 'On' : 'Off'}
                </div>
              </div>
            </div>

            {/* 5 Scene PNG Wallpapers */}
            <div>
              <div
                className="flex items-center gap-1.5 mb-2"
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8 }}
              >
                <PixelIcon name="file_image" size={14} />
                <span>Pixel-Art Scenes ({IMAGE_WALLPAPERS.length})</span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {IMAGE_WALLPAPERS.map((w) => {
                  const selected = selectedWallpaper.id === w.id
                  return (
                    <button
                      key={w.id}
                      type="button"
                      className="flex flex-col items-center gap-1 p-1 cursor-pointer"
                      style={{
                        background: selected ? 'var(--os-selection-bg)' : 'var(--os-surface-alt)',
                        color: selected ? 'var(--os-selection-text)' : 'var(--os-text)',
                        border: selected
                          ? '2px solid var(--os-accent-bright)'
                          : '2px solid var(--os-border-dark)',
                      }}
                      onClick={() => {
                        audioEngine.playSfx('click')
                        updateDraft({ wallpaperId: w.id })
                      }}
                    >
                      <img
                        src={w.src}
                        alt={w.label}
                        style={{
                          width: '100%',
                          height: 38,
                          objectFit: 'cover',
                          display: 'block',
                          background: w.color,
                        }}
                      />
                      <span
                        style={{
                          fontFamily: "'Press Start 2P', monospace",
                          fontSize: 6,
                          lineHeight: 1.2,
                          textAlign: 'center',
                        }}
                      >
                        {w.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* 6 Win98 Solid Colors */}
            <div>
              <div
                className="flex items-center gap-1.5 mb-2"
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8 }}
              >
                <PixelIcon name="paint" size={14} />
                <span>Classic Solid Colors ({SOLID_WALLPAPERS.length})</span>
              </div>
              <div className="grid grid-cols-6 gap-2">
                {SOLID_WALLPAPERS.map((w) => {
                  const selected = selectedWallpaper.id === w.id
                  return (
                    <button
                      key={w.id}
                      type="button"
                      className="flex flex-col items-center gap-1 p-1 cursor-pointer"
                      style={{
                        background: selected ? 'var(--os-selection-bg)' : 'var(--os-surface-alt)',
                        color: selected ? 'var(--os-selection-text)' : 'var(--os-text)',
                        border: selected
                          ? '2px solid var(--os-accent-bright)'
                          : '2px solid var(--os-border-dark)',
                      }}
                      onClick={() => {
                        audioEngine.playSfx('click')
                        updateDraft({ wallpaperId: w.id })
                      }}
                    >
                      <div
                        style={{
                          width: '100%',
                          height: 24,
                          background: w.color,
                          border: '1px solid #000',
                        }}
                      />
                      <span
                        style={{
                          fontFamily: "'Press Start 2P', monospace",
                          fontSize: 5.5,
                          lineHeight: 1.2,
                          textAlign: 'center',
                        }}
                      >
                        {w.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="dropdown-divider" />

            {/* 3 OS Themes */}
            <div>
              <div
                className="flex items-center gap-1.5 mb-2"
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8 }}
              >
                <PixelIcon name="settings" size={14} />
                <span>OS Chrome Theme</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {THEMES.map((t) => {
                  const active = draft.theme === t.id
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className="pixel-border-out p-2 text-left flex flex-col gap-1.5 cursor-pointer"
                      style={{
                        background: active ? 'var(--os-selection-bg)' : 'var(--os-surface-alt)',
                        color: active ? 'var(--os-selection-text)' : 'var(--os-text)',
                        outline: active ? '2px solid var(--os-accent-bright)' : 'none',
                      }}
                      onClick={() => {
                        audioEngine.playSfx('click')
                        updateDraft({ theme: t.id })
                      }}
                    >
                      <div className="flex items-center gap-1">
                        {[t.swatch.bg, t.swatch.surface, t.swatch.title, t.swatch.accent].map(
                          (hex, i) => (
                            <span
                              key={i}
                              style={{
                                width: 12,
                                height: 12,
                                background: hex,
                                border: '1px solid #000',
                                display: 'inline-block',
                              }}
                            />
                          )
                        )}
                      </div>
                      <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 6.5 }}>
                        {t.label}
                      </div>
                      <div
                        style={{
                          fontFamily: "'VT323', monospace",
                          fontSize: 13,
                          lineHeight: 1.15,
                          opacity: 0.9,
                        }}
                      >
                        {t.description}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="dropdown-divider" />

            {/* Toggles */}
            <div>
              <div
                className="flex items-center gap-1.5 mb-2"
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8 }}
              >
                <PixelIcon name="check" size={14} />
                <span>Display, Audio & Boot Behavior</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  { key: 'crtScanlines', label: 'CRT Scanlines' },
                  { key: 'animations', label: 'UI Animations' },
                  { key: 'soundEnabled', label: 'System Sounds' },
                  { key: 'skipBoot', label: 'Skip Boot Screen' },
                ].map((opt) => {
                  const checked = Boolean(draft[opt.key])
                  return (
                    <label
                      key={opt.key}
                      className="flex items-center gap-2.5 p-1.5 pixel-border-in cursor-pointer"
                      style={{ background: 'var(--os-input-bg)' }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          audioEngine.playSfx('click')
                          updateDraft({ [opt.key]: e.target.checked })
                        }}
                      />
                      <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7 }}>
                        {opt.label}
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'sound' && (
          <div className="flex flex-col gap-3">
            <div className="pixel-border-out p-2.5 flex items-center justify-between gap-2" style={{ background: 'var(--os-surface-alt)' }}>
              <div className="flex items-center gap-2">
                <PixelIcon name={draft.soundEnabled ? 'sound_on' : 'sound_off'} size={18} />
                <div>
                  <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8 }}>
                    Web Audio Event Scheme
                  </div>
                  <div style={{ fontFamily: "'VT323', monospace", fontSize: 15, color: 'var(--os-text-muted)' }}>
                    Preview plays immediately via Web Audio synthesizer (even if muted)
                  </div>
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(draft.soundEnabled)}
                  onChange={(e) => updateDraft({ soundEnabled: e.target.checked })}
                />
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7 }}>
                  {draft.soundEnabled ? 'Enabled' : 'Muted'}
                </span>
              </label>
            </div>

            <div className="flex flex-col gap-2">
              {SOUND_EVENTS.map((ev) => {
                const currentVal = draft.soundScheme?.[ev.key] ?? ''
                const hasCustom =
                  currentVal !== '' && !SOUND_OPTIONS.some((o) => o.value === currentVal)
                return (
                  <div
                    key={ev.key}
                    className="pixel-border-in p-2 flex items-center gap-3"
                    style={{ background: 'var(--os-input-bg)' }}
                  >
                    <span
                      style={{
                        fontFamily: "'Press Start 2P', monospace",
                        fontSize: 7,
                        width: 110,
                        flexShrink: 0,
                      }}
                    >
                      {ev.label}
                    </span>
                    <select
                      className="pixel-select flex-1"
                      aria-label={`${ev.label} sound`}
                      value={currentVal}
                      onChange={(e) =>
                        updateDraft({
                          soundScheme: { [ev.key]: e.target.value },
                        })
                      }
                    >
                      {hasCustom && (
                        <option value={currentVal}>{currentVal}</option>
                      )}
                      {SOUND_OPTIONS.map((opt) => (
                        <option key={opt.label} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="pixel-btn"
                      title={`Preview ${ev.label} sound`}
                      aria-label={`Preview ${ev.label} sound`}
                      onClick={() => audioEngine.playSfx(ev.key, { force: true })}
                    >
                      ▶
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {tab === 'system' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3 pixel-border-out p-3" style={{ background: 'var(--os-surface-alt)' }}>
              <PixelIcon name="pixelos_logo" size={48} />
              <div>
                <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11 }}>
                  PixelOS 98
                </div>
                <div style={{ fontFamily: "'VT323', monospace", fontSize: 18, color: 'var(--os-text-muted)' }}>
                  Version 2.0.0 — MERN + MVC Edition
                </div>
              </div>
            </div>

            <div className="pixel-border-in p-3" style={{ background: 'var(--os-input-bg)' }}>
              <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, marginBottom: 8 }}>
                Client & Host Telemetry
              </div>
              <div
                className="grid grid-cols-1 gap-1"
                style={{ fontFamily: "'VT323', monospace", fontSize: 17, lineHeight: 1.4 }}
              >
                <div>Platform: {platformLabel}</div>
                <div>Screen: {screenLabel}</div>
                <div>Persistence: {telemetry?.dbMode || 'connecting'}</div>
                <div>
                  Socket.IO: {socketStatus} ({onlineCount} online)
                </div>
                <div>
                  Browser Agent:{' '}
                  {typeof navigator !== 'undefined' ? navigator.userAgent.split(' ')[0] : 'Browser'}
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                className="pixel-btn"
                onClick={() => {
                  audioEngine.playSfx('click')
                  openApp?.('about')
                }}
              >
                <PixelIcon name="about" size={12} />
                Open System Properties (About)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Win98 Property Sheet Footer */}
      <div
        className="flex items-center justify-between gap-2 px-3 py-2 flex-wrap"
        style={{ borderTop: '2px solid var(--os-border-light)', background: 'var(--os-surface)' }}
      >
        <button
          type="button"
          className="pixel-btn"
          disabled={saving}
          onClick={handleResetDefaults}
        >
          <PixelIcon name="refresh" size={12} />
          Reset Defaults
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="pixel-btn"
            disabled={saving}
            onClick={handleOk}
          >
            OK
          </button>
          <button
            type="button"
            className="pixel-btn"
            disabled={saving}
            onClick={handleCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="pixel-btn"
            disabled={saving || !isDirty}
            onClick={handleApply}
          >
            {saving ? 'Saving...' : 'Apply'}
          </button>
        </div>
      </div>
    </div>
  )
}
