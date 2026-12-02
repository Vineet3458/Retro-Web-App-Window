// components/ContextMenu.jsx
// Single viewport-clamped Win98 desktop right-click context menu
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { APPS } from '../../constants/apps'
import { Z } from '../../constants/zIndex'
import { TASKBAR_HEIGHT } from '../../models/windowModel'
import { vfsApi } from '../../services/vfsApi'
import { useOs } from '../../controllers/OsContext'
import { PixelIcon } from './PixelIcon'

const FALLBACK_WIDTH = 196
const FALLBACK_HEIGHT = 210

function clampPosition(x, y, width, height) {
  if (typeof window === 'undefined') return { left: x, top: y }
  const maxX = Math.max(4, window.innerWidth - width - 4)
  const maxY = Math.max(4, window.innerHeight - TASKBAR_HEIGHT - height - 4)
  return {
    left: Math.max(4, Math.min(x, maxX)),
    top: Math.max(4, Math.min(y, maxY)),
  }
}

export default function ContextMenu({ x, y, onClose, onOpen, onRefresh }) {
  const menuRef = useRef(null)
  const { playSfx, pushToast, refreshTelemetry, refreshLogs } = useOs()
  const [pos, setPos] = useState(() => clampPosition(x, y, FALLBACK_WIDTH, FALLBACK_HEIGHT))

  useLayoutEffect(() => {
    const el = menuRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    setPos(clampPosition(x, y, rect.width || FALLBACK_WIDTH, rect.height || FALLBACK_HEIGHT))
  }, [x, y])

  useEffect(() => {
    const handleMouseDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        onClose()
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    document.addEventListener('mousedown', handleMouseDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  const handleRefresh = async () => {
    playSfx('click')
    onClose()
    if (typeof onRefresh === 'function') {
      onRefresh()
    }
    await Promise.allSettled([refreshTelemetry(), refreshLogs(20)])
    pushToast({
      title: 'Desktop Refreshed',
      message: 'System telemetry and desktop state synchronized.',
      iconName: 'refresh',
      duration: 2500,
    })
  }

  const handleNewFolder = async () => {
    playSfx('click')
    onClose()
    const folderName = `New Folder ${new Date().toTimeString().slice(0, 8).replace(/:/g, '')}`
    try {
      await vfsApi.createNode({
        name: folderName,
        type: 'folder',
        parentPath: '/C:',
      })
      pushToast({
        title: 'Folder Created',
        message: `Created /C:/${folderName}`,
        iconName: 'new_folder',
        duration: 3000,
      })
      onOpen(APPS.FILE_EXPLORER, { path: '/C:' })
    } catch {
      onOpen(APPS.FILE_EXPLORER, { path: '/C:', action: 'new_folder' })
    }
  }

  const handleOpenApp = (appId) => {
    playSfx('click')
    onOpen(appId)
    onClose()
  }

  const items = [
    { label: 'Refresh', iconName: 'refresh', action: handleRefresh },
    { label: 'New Folder', iconName: 'new_folder', action: handleNewFolder },
    { divider: true },
    { label: 'Open Terminal', iconName: 'terminal', action: () => handleOpenApp(APPS.TERMINAL) },
    { label: 'Open Notepad', iconName: 'notepad', action: () => handleOpenApp(APPS.NOTEPAD) },
    { label: 'Open Paint', iconName: 'paint', action: () => handleOpenApp(APPS.PAINT) },
    { divider: true },
    { label: 'Display Settings', iconName: 'settings', action: () => handleOpenApp(APPS.SETTINGS) },
  ]

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label="Desktop Context Menu"
      className="dropdown-menu py-1"
      style={{
        position: 'fixed',
        left: pos.left,
        top: pos.top,
        zIndex: Z.CONTEXT_MENU,
        minWidth: 196,
      }}
      onMouseDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => {
        e.preventDefault()
        e.stopPropagation()
      }}
    >
      {items.map((item, idx) =>
        item.divider ? (
          <div key={`div-${idx}`} className="dropdown-divider" />
        ) : (
          <button
            key={item.label}
            type="button"
            role="menuitem"
            className="dropdown-item w-full text-left border-0 bg-transparent"
            onClick={item.action}
          >
            <PixelIcon name={item.iconName} size={16} />
            <span>{item.label}</span>
          </button>
        )
      )}
    </div>
  )
}
