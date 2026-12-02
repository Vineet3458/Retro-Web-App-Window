// Global OS Controller Context: settings, theme, wallpaper, portfolio, messages, telemetry, sockets, and toasts
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react'
import {
  DEFAULT_OS_SETTINGS,
  DEFAULT_PORTFOLIO_PROFILE,
  normalizeOsSettings,
  normalizePortfolioProfile,
  normalizeMessage,
} from '../models/portfolioModel'
import { getWallpaperById, getWallpaperStyle } from '../constants/wallpapers'
import { THEME_IDS, getThemeById } from '../constants/themes'
import { settingsApi } from '../services/settingsApi'
import { portfolioApi } from '../services/portfolioApi'
import { systemApi } from '../services/systemApi'
import { socketService, SOCKET_EVENTS } from '../services/socketService'
import { audioEngine } from '../services/audioEngine'

const SETTINGS_CACHE_KEY = 'pixelos_settings_cache_v1'
const LEGACY_WALLPAPER_KEY = 'pixelos_wallpaper'

function loadCachedSettings() {
  if (typeof window === 'undefined') return { ...DEFAULT_OS_SETTINGS }
  try {
    const raw = window.localStorage.getItem(SETTINGS_CACHE_KEY)
    if (raw) {
      return normalizeOsSettings(JSON.parse(raw))
    }
    const legacyWp = window.localStorage.getItem(LEGACY_WALLPAPER_KEY)
    if (legacyWp) {
      return normalizeOsSettings({ wallpaperId: legacyWp })
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_OS_SETTINGS }
}

function saveCachedSettings(settings) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(settings))
  } catch {
    // ignore storage errors
  }
}

export const OsContext = createContext(null)

export function OsProvider({ children }) {
  const [settings, setSettings] = useState(loadCachedSettings)
  const [settingsLoaded, setSettingsLoaded] = useState(false)

  const [portfolio, setPortfolio] = useState(DEFAULT_PORTFOLIO_PROFILE)
  const [portfolioLoading, setPortfolioLoading] = useState(true)

  const [messages, setMessages] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)

  const [socketStatus, setSocketStatus] = useState('disconnected')
  const [onlineCount, setOnlineCount] = useState(1)
  const [activeSockets, setActiveSockets] = useState(0)
  const [telemetry, setTelemetry] = useState({
    dbMode: 'connecting',
    status: 'checking',
    uptime: 0,
  })
  const [systemLogs, setSystemLogs] = useState([])

  const [toasts, setToasts] = useState([])
  const [activeApp, setActiveApp] = useState(null)
  const [booted, setBooted] = useState(false)
  const [powerState, setPowerState] = useState('booting') // 'booting' | 'running' | 'restarting' | 'shutdown'

  const activeAppRef = useRef(activeApp)
  activeAppRef.current = activeApp

  const windowLauncherRef = useRef(null)
  const toastIdRef = useRef(0)

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const pushToast = useCallback(
    ({ title = 'PixelOS 98', message = '', type = 'info', iconName = 'about', duration = 4500 } = {}) => {
      const id = ++toastIdRef.current
      const toast = {
        id,
        title,
        message,
        type,
        iconName,
        createdAt: Date.now(),
      }
      setToasts((prev) => [...prev.slice(-3), toast])
      if (duration > 0 && typeof window !== 'undefined') {
        window.setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id))
        }, duration)
      }
      return id
    },
    []
  )

  // Apply theme, animations, audio settings, and cache whenever settings change
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const root = document.documentElement
      root.setAttribute('data-theme', settings.theme || THEME_IDS.CLASSIC)
      root.classList.toggle('no-animations', settings.animations === false)
    }

    audioEngine.setMuted(settings.soundEnabled === false)
    const vol = settings.soundVolume !== undefined ? Math.round(Number(settings.soundVolume) * 100) : 65
    audioEngine.setVolume(vol)
    if (settings.soundScheme) {
      audioEngine.setSoundScheme(settings.soundScheme)
    }

    saveCachedSettings(settings)
  }, [settings])

  const refreshPortfolio = useCallback(async () => {
    setPortfolioLoading(true)
    try {
      const data = await portfolioApi.getPortfolio()
      if (data) {
        setPortfolio(normalizePortfolioProfile(data))
      }
    } catch {
      // keep fallback profile offline
    } finally {
      setPortfolioLoading(false)
    }
  }, [])

  const refreshMessages = useCallback(async (params = { limit: 50 }) => {
    try {
      const data = await portfolioApi.getMessages(params)
      const list = Array.isArray(data) ? data : data?.messages || []
      const normalized = list.map(normalizeMessage).filter(Boolean)
      setMessages(normalized)
      if (typeof data?.unreadCount === 'number') {
        setUnreadCount(data.unreadCount)
      } else {
        setUnreadCount(normalized.filter((m) => m.channel === 'contact' && !m.isRead).length)
      }
      return normalized
    } catch {
      return []
    }
  }, [])

  const refreshTelemetry = useCallback(async () => {
    try {
      const [healthRes, telRes] = await Promise.allSettled([
        systemApi.getHealth(),
        systemApi.getTelemetry(),
      ])
      setTelemetry((prev) => ({
        ...prev,
        ...(healthRes.status === 'fulfilled' && healthRes.value ? healthRes.value : {}),
        ...(telRes.status === 'fulfilled' && telRes.value ? telRes.value : {}),
      }))
    } catch {
      // ignore offline
    }
  }, [])

  const refreshLogs = useCallback(async (limit = 30) => {
    try {
      const data = await systemApi.getLogs(limit)
      const list = Array.isArray(data) ? data : data?.logs || []
      setSystemLogs(list)
      return list
    } catch {
      return []
    }
  }, [])

  // Initial REST hydration
  useEffect(() => {
    let cancelled = false

    async function hydrate() {
      const [settingsRes, portfolioRes, messagesRes, healthRes, telRes, logsRes] = await Promise.allSettled([
        settingsApi.getSettings(),
        portfolioApi.getPortfolio(),
        portfolioApi.getMessages({ limit: 50 }),
        systemApi.getHealth(),
        systemApi.getTelemetry(),
        systemApi.getLogs(30),
      ])

      if (cancelled) return

      if (settingsRes.status === 'fulfilled' && settingsRes.value) {
        const normalized = normalizeOsSettings(settingsRes.value)
        setSettings(normalized)
        if (normalized.skipBoot) {
          setBooted(true)
          setPowerState('running')
        }
      }
      setSettingsLoaded(true)

      if (portfolioRes.status === 'fulfilled' && portfolioRes.value) {
        setPortfolio(normalizePortfolioProfile(portfolioRes.value))
      }
      setPortfolioLoading(false)

      if (messagesRes.status === 'fulfilled' && messagesRes.value) {
        const list = Array.isArray(messagesRes.value)
          ? messagesRes.value
          : messagesRes.value?.messages || []
        const normalized = list.map(normalizeMessage).filter(Boolean)
        setMessages(normalized)
        if (typeof messagesRes.value?.unreadCount === 'number') {
          setUnreadCount(messagesRes.value.unreadCount)
        } else {
          setUnreadCount(normalized.filter((m) => m.channel === 'contact' && !m.isRead).length)
        }
      }

      setTelemetry((prev) => ({
        ...prev,
        ...(healthRes.status === 'fulfilled' && healthRes.value ? healthRes.value : {}),
        ...(telRes.status === 'fulfilled' && telRes.value ? telRes.value : {}),
      }))

      if (logsRes.status === 'fulfilled' && logsRes.value) {
        const list = Array.isArray(logsRes.value) ? logsRes.value : logsRes.value?.logs || []
        setSystemLogs(list)
      }
    }

    hydrate()
    return () => {
      cancelled = true
    }
  }, [])

  // Socket.IO connection & real-time event listeners
  useEffect(() => {
    socketService.connect()
    const unsubStatus = socketService.onStatusChange((status) => {
      setSocketStatus(status)
    })

    const unsubPresence = socketService.on(SOCKET_EVENTS.OS_PRESENCE, (payload) => {
      if (!payload) return
      if (typeof payload.onlineCount === 'number') setOnlineCount(payload.onlineCount)
      if (typeof payload.activeSockets === 'number') setActiveSockets(payload.activeSockets)
    })

    const unsubTelemetry = socketService.on(SOCKET_EVENTS.SYSTEM_TELEMETRY, (payload) => {
      if (!payload) return
      setTelemetry((prev) => ({ ...prev, ...payload }))
      if (typeof payload.onlineCount === 'number') setOnlineCount(payload.onlineCount)
    })

    const unsubEvent = socketService.on(SOCKET_EVENTS.SYSTEM_EVENT, (payload) => {
      const evt = payload?.event || payload
      if (!evt) return
      setSystemLogs((prev) => [evt, ...prev].slice(0, 50))
    })

    const unsubSettings = socketService.on(SOCKET_EVENTS.SETTINGS_UPDATED, (payload) => {
      const next = payload?.settings || payload
      if (next && typeof next === 'object') {
        setSettings((prev) => normalizeOsSettings({ ...prev, ...next }))
      }
    })

    const unsubMsgNew = socketService.on(SOCKET_EVENTS.MESSAGE_NEW, (payload) => {
      const raw = payload?.message || payload
      const normalized = normalizeMessage(raw)
      if (!normalized) return
      setMessages((prev) => {
        if (prev.some((m) => m.id === normalized.id)) return prev
        return [normalized, ...prev]
      })
      if (typeof payload?.unreadCount === 'number') {
        setUnreadCount(payload.unreadCount)
      } else if (normalized.channel === 'contact' && !normalized.isRead) {
        setUnreadCount((c) => c + 1)
      }
      audioEngine.playSfx('notify')
      pushToast({
        title: normalized.channel === 'contact' ? 'New Contact Message' : 'New Guestbook Entry',
        message: `${normalized.senderName}: ${normalized.subject || normalized.body.slice(0, 48)}`,
        iconName: 'mail',
      })
    })

    const unsubMsgRead = socketService.on(SOCKET_EVENTS.MESSAGE_READ, (payload) => {
      if (!payload?.id) return
      setMessages((prev) =>
        prev.map((m) => (m.id === String(payload.id) ? { ...m, isRead: true } : m))
      )
      if (typeof payload.unreadCount === 'number') {
        setUnreadCount(payload.unreadCount)
      } else {
        setUnreadCount((c) => Math.max(0, c - 1))
      }
    })

    const unsubMsgDel = socketService.on(SOCKET_EVENTS.MESSAGE_DELETED, (payload) => {
      if (!payload?.id) return
      setMessages((prev) => prev.filter((m) => m.id !== String(payload.id)))
    })

    const unsubScore = socketService.on(SOCKET_EVENTS.SCORE_NEW, (payload) => {
      if (!payload?.score) return
      if (payload.isTopTen) {
        pushToast({
          title: 'Minesweeper Leaderboard',
          message: `${payload.score.playerName} set ${payload.score.timeSeconds}s (${payload.score.difficulty})!`,
          iconName: 'minesweeper',
        })
      }
    })

    const heartbeatId = window.setInterval(() => {
      socketService.sendHeartbeat(activeAppRef.current)
    }, 25000)

    return () => {
      window.clearInterval(heartbeatId)
      unsubStatus()
      unsubPresence()
      unsubTelemetry()
      unsubEvent()
      unsubSettings()
      unsubMsgNew()
      unsubMsgRead()
      unsubMsgDel()
      unsubScore()
    }
  }, [pushToast])

  const updateSettings = useCallback(async (patch) => {
    let optimisticNext = null
    setSettings((prev) => {
      optimisticNext = normalizeOsSettings({
        ...prev,
        ...patch,
        soundScheme: {
          ...prev.soundScheme,
          ...(patch?.soundScheme || {}),
        },
      })
      return optimisticNext
    })

    try {
      const saved = await settingsApi.updateSettings(patch)
      if (saved) {
        const normalized = normalizeOsSettings(saved)
        setSettings(normalized)
        return normalized
      }
      return optimisticNext
    } catch {
      return optimisticNext
    }
  }, [])

  const resetSettings = useCallback(async () => {
    const fallback = { ...DEFAULT_OS_SETTINGS }
    setSettings(fallback)
    try {
      const saved = await settingsApi.resetSettings()
      if (saved) {
        const normalized = normalizeOsSettings(saved)
        setSettings(normalized)
        return normalized
      }
      return fallback
    } catch {
      return fallback
    }
  }, [])

  const toggleMute = useCallback(() => {
    const nextSoundEnabled = settings.soundEnabled === false
    updateSettings({ soundEnabled: nextSoundEnabled })
  }, [settings.soundEnabled, updateSettings])

  const playSfx = useCallback((type = 'click', opts = {}) => {
    return audioEngine.playSfx(type, opts)
  }, [])

  const updatePortfolio = useCallback(async (payload, adminPin) => {
    const updated = await portfolioApi.updatePortfolio(payload, adminPin)
    if (updated) {
      const normalized = normalizePortfolioProfile(updated)
      setPortfolio(normalized)
      return normalized
    }
    return null
  }, [])

  const sendMessage = useCallback(async (payload) => {
    const res = await portfolioApi.sendMessage(payload)
    const raw = res?.message || res
    const normalized = normalizeMessage(raw)
    if (normalized) {
      setMessages((prev) => {
        if (prev.some((m) => m.id === normalized.id)) return prev
        return [normalized, ...prev]
      })
    }
    return normalized
  }, [])

  const markMessageRead = useCallback(async (id, isRead = true) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === String(id) ? { ...m, isRead } : m))
    )
    try {
      const res = await portfolioApi.markMessageRead(id, isRead)
      if (typeof res?.unreadCount === 'number') {
        setUnreadCount(res.unreadCount)
      }
      return res
    } catch (err) {
      refreshMessages()
      throw err
    }
  }, [refreshMessages])

  const deleteMessage = useCallback(async (id, adminPin) => {
    await portfolioApi.deleteMessage(id, adminPin)
    setMessages((prev) => prev.filter((m) => m.id !== String(id)))
  }, [])

  const registerWindowLauncher = useCallback((launcherFn) => {
    windowLauncherRef.current = typeof launcherFn === 'function' ? launcherFn : null
  }, [])

  const openApp = useCallback((appId, launchProps = null, options = {}) => {
    if (typeof windowLauncherRef.current === 'function') {
      return windowLauncherRef.current(appId, launchProps, options)
    }
    return null
  }, [])

  const completeBoot = useCallback(() => {
    setBooted(true)
    setPowerState('running')
    audioEngine.playSfx('startup')
  }, [])

  const restartOs = useCallback(() => {
    setPowerState('restarting')
    setBooted(false)
  }, [])

  const shutdownOs = useCallback(() => {
    audioEngine.stop()
    setPowerState('shutdown')
  }, [])

  const wallpaper = useMemo(
    () => getWallpaperById(settings.wallpaperId),
    [settings.wallpaperId]
  )

  const wallpaperStyle = useMemo(
    () => getWallpaperStyle(wallpaper),
    [wallpaper]
  )

  const theme = useMemo(
    () => getThemeById(settings.theme),
    [settings.theme]
  )

  const value = useMemo(
    () => ({
      settings,
      settingsLoaded,
      updateSettings,
      resetSettings,
      theme,
      wallpaper,
      wallpaperStyle,
      soundMuted: settings.soundEnabled === false,
      toggleMute,
      playSfx,
      portfolio,
      portfolioLoading,
      refreshPortfolio,
      updatePortfolio,
      messages,
      unreadCount,
      refreshMessages,
      sendMessage,
      markMessageRead,
      deleteMessage,
      socketStatus,
      isOnline: socketStatus === 'connected',
      onlineCount,
      activeSockets,
      telemetry,
      systemLogs,
      refreshTelemetry,
      refreshLogs,
      toasts,
      pushToast,
      dismissToast,
      activeApp,
      setActiveApp,
      registerWindowLauncher,
      openApp,
      booted,
      setBooted,
      powerState,
      setPowerState,
      completeBoot,
      restartOs,
      shutdownOs,
    }),
    [
      settings,
      settingsLoaded,
      updateSettings,
      resetSettings,
      theme,
      wallpaper,
      wallpaperStyle,
      toggleMute,
      playSfx,
      portfolio,
      portfolioLoading,
      refreshPortfolio,
      updatePortfolio,
      messages,
      unreadCount,
      refreshMessages,
      sendMessage,
      markMessageRead,
      deleteMessage,
      socketStatus,
      onlineCount,
      activeSockets,
      telemetry,
      systemLogs,
      refreshTelemetry,
      refreshLogs,
      toasts,
      pushToast,
      dismissToast,
      activeApp,
      registerWindowLauncher,
      openApp,
      booted,
      powerState,
      completeBoot,
      restartOs,
      shutdownOs,
    ]
  )

  return <OsContext.Provider value={value}>{children}</OsContext.Provider>
}

export function useOs() {
  const ctx = useContext(OsContext)
  if (!ctx) {
    throw new Error('useOs must be used within an OsProvider')
  }
  return ctx
}

export default OsContext
