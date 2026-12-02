// Window Manager Controller — multi-arg openWindow(appId, launchProps), bounds clamping, and localStorage session restore
import { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import { APPS, APP_DEFAULTS, getAppDefaults } from '../constants/apps'
import { Z } from '../constants/zIndex'
import {
  WINDOW_SESSION_KEY,
  clampWindowBounds,
  createWindowRecord,
  getViewportBounds,
  loadWindowSession,
  serializeWindowSession,
} from '../models/windowModel'
import { audioEngine } from '../services/audioEngine'

export { APPS, APP_DEFAULTS, getAppDefaults }

function normalizeZOrder(wins, topZRef) {
  const sorted = [...wins].sort((a, b) => a.zIndex - b.zIndex)
  let z = Z.WINDOW_BASE
  const zMap = new Map()
  sorted.forEach((w) => {
    zMap.set(w.id, z++)
  })
  topZRef.current = z
  return wins.map((w) => ({ ...w, zIndex: zMap.get(w.id) ?? w.zIndex }))
}

export function useWindowManager() {
  const initialWindows = useMemo(() => loadWindowSession(), [])
  const [wins, setWins] = useState(initialWindows)

  const maxId = initialWindows.reduce((acc, w) => Math.max(acc, Number(w.id) || 0), 0)
  const maxZ = initialWindows.reduce((acc, w) => Math.max(acc, Number(w.zIndex) || Z.WINDOW_BASE), Z.WINDOW_BASE)

  const nextIdRef = useRef(maxId)
  const topZRef = useRef(maxZ)

  const allocateZ = useCallback((currentWins = []) => {
    let nextZ = ++topZRef.current
    if (nextZ >= Z.WINDOW_MAX) {
      const normalized = normalizeZOrder(currentWins, topZRef)
      nextZ = ++topZRef.current
      return { nextZ, baseWins: normalized }
    }
    return { nextZ, baseWins: currentWins }
  }, [])

  // Persist window session to localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(WINDOW_SESSION_KEY, serializeWindowSession(wins))
    } catch {
      // ignore storage quota errors
    }
  }, [wins])

  // Re-clamp windows on browser viewport resize
  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const handleResize = () => {
      const viewport = getViewportBounds()
      setWins((prev) =>
        prev.map((w) => {
          if (w.maximized) {
            return { ...w, x: 0, y: 0, width: viewport.width, height: viewport.height }
          }
          const clamped = clampWindowBounds(
            {
              x: w.x,
              y: w.y,
              width: w.width,
              height: w.height,
              minWidth: w.minWidth,
              minHeight: w.minHeight,
            },
            viewport
          )
          return { ...w, ...clamped }
        })
      )
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const openWindow = useCallback(
    (appId, launchProps = null, options = {}) => {
      if (!APP_DEFAULTS[appId]) return null
      let openedId = null

      setWins((prev) => {
        const { nextZ, baseWins } = allocateZ(prev)
        const allowMultiple = Boolean(options.newInstance || launchProps?.newInstance)
        const existing = allowMultiple ? null : baseWins.find((w) => w.appId === appId)

        if (existing) {
          openedId = existing.id
          const nextTitle =
            launchProps?.title ||
            (launchProps?.fileName && appId === APPS.NOTEPAD
              ? `${launchProps.fileName} - Notepad`
              : launchProps?.fileName && appId === APPS.PAINT
              ? `${launchProps.fileName} - Paint`
              : existing.title)

          return baseWins.map((w) =>
            w.id === existing.id
              ? {
                  ...w,
                  zIndex: nextZ,
                  minimized: false,
                  title: nextTitle,
                  launchProps: launchProps !== null ? launchProps : w.launchProps,
                }
              : w
          )
        }

        const newId = ++nextIdRef.current
        openedId = newId
        const customTitle =
          launchProps?.title ||
          (launchProps?.fileName && appId === APPS.NOTEPAD
            ? `${launchProps.fileName} - Notepad`
            : launchProps?.fileName && appId === APPS.PAINT
            ? `${launchProps.fileName} - Paint`
            : null)

        const record = createWindowRecord({
          id: newId,
          appId,
          zIndex: nextZ,
          existingCount: baseWins.length,
          launchProps,
          customTitle,
        })
        if (!record) return baseWins
        return [...baseWins, record]
      })

      return openedId
    },
    [allocateZ]
  )

  const closeWindow = useCallback((id) => {
    setWins((prev) => prev.filter((w) => w.id !== id))
  }, [])

  const focusWindow = useCallback(
    (id) => {
      setWins((prev) => {
        const { nextZ, baseWins } = allocateZ(prev)
        return baseWins.map((w) =>
          w.id === id ? { ...w, zIndex: nextZ, minimized: false } : w
        )
      })
    },
    [allocateZ]
  )

  const minimizeWindow = useCallback(
    (id) => {
      setWins((prev) => {
        const target = prev.find((w) => w.id === id)
        if (!target) return prev
        const nextMinimized = !target.minimized
        if (nextMinimized) {
          audioEngine.playSfx('minimize')
        }
        const { nextZ, baseWins } = allocateZ(prev)
        return baseWins.map((w) =>
          w.id === id
            ? {
                ...w,
                minimized: nextMinimized,
                zIndex: nextMinimized ? w.zIndex : nextZ,
              }
            : w
        )
      })
    },
    [allocateZ]
  )

  const maximizeWindow = useCallback(
    (id) => {
      const viewport = getViewportBounds()
      setWins((prev) => {
        const { nextZ, baseWins } = allocateZ(prev)
        return baseWins.map((w) => {
          if (w.id !== id) return w
          if (w.maximized) {
            const restored = clampWindowBounds(
              {
                x: w.prevBounds?.x ?? w.x,
                y: w.prevBounds?.y ?? w.y,
                width: w.prevBounds?.width ?? w.width,
                height: w.prevBounds?.height ?? w.height,
                minWidth: w.minWidth,
                minHeight: w.minHeight,
              },
              viewport
            )
            return {
              ...w,
              maximized: false,
              ...restored,
              prevBounds: null,
              zIndex: nextZ,
            }
          }
          audioEngine.playSfx('maximize')
          return {
            ...w,
            maximized: true,
            minimized: false,
            prevBounds: { x: w.x, y: w.y, width: w.width, height: w.height },
            x: 0,
            y: 0,
            width: viewport.width,
            height: viewport.height,
            zIndex: nextZ,
          }
        })
      })
    },
    [allocateZ]
  )

  const moveWindow = useCallback((id, x, y) => {
    const viewport = getViewportBounds()
    setWins((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w
        const clamped = clampWindowBounds(
          {
            x,
            y,
            width: w.width,
            height: w.height,
            minWidth: w.minWidth,
            minHeight: w.minHeight,
          },
          viewport
        )
        return { ...w, x: clamped.x, y: clamped.y }
      })
    )
  }, [])

  const resizeWindow = useCallback((id, width, height) => {
    const viewport = getViewportBounds()
    setWins((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w
        const clamped = clampWindowBounds(
          {
            x: w.x,
            y: w.y,
            width,
            height,
            minWidth: w.minWidth,
            minHeight: w.minHeight,
          },
          viewport
        )
        return { ...w, width: clamped.width, height: clamped.height }
      })
    )
  }, [])

  const updateWindowTitle = useCallback((id, title) => {
    if (!title) return
    setWins((prev) => prev.map((w) => (w.id === id ? { ...w, title } : w)))
  }, [])

  const updateWindowProps = useCallback((id, launchProps) => {
    setWins((prev) =>
      prev.map((w) =>
        w.id === id
          ? {
              ...w,
              launchProps:
                typeof launchProps === 'function' ? launchProps(w.launchProps) : launchProps,
            }
          : w
      )
    )
  }, [])

  const minimizeAll = useCallback(() => {
    setWins((prev) => prev.map((w) => ({ ...w, minimized: true })))
  }, [])

  const closeAll = useCallback(() => {
    setWins([])
  }, [])

  const activeWindowId = useMemo(() => {
    const visible = wins.filter((w) => !w.minimized)
    if (visible.length === 0) return null
    return visible.reduce((top, w) => (w.zIndex > top.zIndex ? w : top), visible[0]).id
  }, [wins])

  return {
    windows: wins,
    activeWindowId,
    openWindow,
    openApp: openWindow,
    closeWindow,
    focusWindow,
    minimizeWindow,
    maximizeWindow,
    moveWindow,
    resizeWindow,
    updateWindowTitle,
    updateWindowProps,
    minimizeAll,
    closeAll,
  }
}

export default useWindowManager
