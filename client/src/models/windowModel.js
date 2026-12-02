// Window domain model: bounds clamping, creation, and session serialization
import { APP_DEFAULTS } from '../constants/apps'

export const TASKBAR_HEIGHT = 36
export const WINDOW_SESSION_KEY = 'pixelos_window_session_v1'

export function getViewportBounds() {
  if (typeof window === 'undefined') {
    return { width: 1280, height: 720 }
  }
  return {
    width: Math.max(320, window.innerWidth),
    height: Math.max(240, window.innerHeight - TASKBAR_HEIGHT),
  }
}

export function clampWindowBounds({ x, y, width, height, minWidth = 220, minHeight = 160 }, viewport = getViewportBounds()) {
  const safeW = Math.max(minWidth, Math.min(width, Math.max(minWidth, viewport.width)))
  const safeH = Math.max(minHeight, Math.min(height, Math.max(minHeight, viewport.height)))
  const maxX = Math.max(0, viewport.width - Math.min(safeW, viewport.width))
  const maxY = Math.max(0, viewport.height - 32)
  return {
    x: Math.max(0, Math.min(Number.isFinite(x) ? x : 40, maxX)),
    y: Math.max(0, Math.min(Number.isFinite(y) ? y : 40, maxY)),
    width: safeW,
    height: safeH,
  }
}

export function createWindowRecord({ id, appId, zIndex, existingCount = 0, launchProps = null, customTitle = null }) {
  const defaults = APP_DEFAULTS[appId]
  if (!defaults) return null

  const offset = (existingCount % 8) * 20
  const bounds = clampWindowBounds({
    x: defaults.x + offset,
    y: defaults.y + offset,
    width: defaults.width,
    height: defaults.height,
    minWidth: defaults.minWidth,
    minHeight: defaults.minHeight,
  })

  return {
    id,
    appId,
    title: customTitle || launchProps?.title || defaults.title,
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    minWidth: defaults.minWidth || 220,
    minHeight: defaults.minHeight || 160,
    zIndex,
    minimized: false,
    maximized: false,
    prevBounds: null,
    launchProps: launchProps || null,
  }
}

export function serializeWindowSession(windows) {
  try {
    const clean = (Array.isArray(windows) ? windows : []).map((w) => ({
      id: w.id,
      appId: w.appId,
      title: w.title,
      x: w.x,
      y: w.y,
      width: w.width,
      height: w.height,
      zIndex: w.zIndex,
      minimized: Boolean(w.minimized),
      maximized: Boolean(w.maximized),
      prevBounds: w.prevBounds || null,
      launchProps: w.launchProps || null,
    }))
    return JSON.stringify(clean)
  } catch {
    return '[]'
  }
}

export function loadWindowSession() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(WINDOW_SESSION_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((w) => w && APP_DEFAULTS[w.appId])
      .map((w, idx) => {
        const defaults = APP_DEFAULTS[w.appId]
        const clamped = w.maximized
          ? {
              x: 0,
              y: 0,
              width: getViewportBounds().width,
              height: getViewportBounds().height,
            }
          : clampWindowBounds({
              x: w.x,
              y: w.y,
              width: w.width || defaults.width,
              height: w.height || defaults.height,
              minWidth: defaults.minWidth,
              minHeight: defaults.minHeight,
            })
        return {
          id: Number(w.id) || idx + 1,
          appId: w.appId,
          title: w.title || defaults.title,
          ...clamped,
          minWidth: defaults.minWidth || 220,
          minHeight: defaults.minHeight || 160,
          zIndex: Number(w.zIndex) || 20 + idx,
          minimized: Boolean(w.minimized),
          maximized: Boolean(w.maximized),
          prevBounds: w.prevBounds || null,
          launchProps: w.launchProps || null,
        }
      })
  } catch {
    return []
  }
}
