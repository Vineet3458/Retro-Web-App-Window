// components/Window.jsx
// Draggable, resizable Win98 window chrome with bounds clamping, PixelIcon titlebar, and context isolation
import React, { useRef, useCallback } from 'react'
import { TASKBAR_HEIGHT } from '../../models/windowModel'
import { PixelIcon } from './PixelIcon'

export default function Window({
  id,
  appId,
  title,
  x,
  y,
  width,
  height,
  minWidth = 220,
  minHeight = 160,
  zIndex,
  minimized,
  maximized,
  onClose,
  onFocus,
  onMinimize,
  onMaximize,
  onMove,
  onResize,
  isActive,
  iconName,
  children,
}) {
  const windowRef = useRef(null)

  // Attach move/up listeners to window so dragging outside the element still works
  const handleTitleMouseDown = useCallback(
    (e) => {
      if (e.button !== 0) return
      onFocus(id)
      if (maximized) return

      const originX = e.clientX - x
      const originY = e.clientY - y

      const onDragMove = (moveEvent) => {
        const maxX = Math.max(0, window.innerWidth - width)
        const maxY = Math.max(0, window.innerHeight - TASKBAR_HEIGHT - 32)
        const nx = Math.max(0, Math.min(moveEvent.clientX - originX, maxX))
        const ny = Math.max(0, Math.min(moveEvent.clientY - originY, maxY))
        onMove(id, nx, ny)
      }

      const cleanup = () => {
        window.removeEventListener('mousemove', onDragMove)
        window.removeEventListener('mouseup', cleanup)
      }

      window.addEventListener('mousemove', onDragMove)
      window.addEventListener('mouseup', cleanup)
    },
    [id, x, y, width, maximized, onFocus, onMove]
  )

  const handleResizeMouseDown = useCallback(
    (e) => {
      if (maximized || e.button !== 0) return
      e.preventDefault()
      e.stopPropagation()
      onFocus(id)

      const startX = e.clientX
      const startW = width
      const startY = e.clientY
      const startH = height

      const onResizeMove = (moveEvent) => {
        const maxW = Math.max(minWidth, window.innerWidth - Math.max(0, x))
        const maxH = Math.max(minHeight, window.innerHeight - TASKBAR_HEIGHT - Math.max(0, y))
        const nextW = Math.max(minWidth, Math.min(startW + moveEvent.clientX - startX, maxW))
        const nextH = Math.max(minHeight, Math.min(startH + moveEvent.clientY - startY, maxH))
        onResize(id, nextW, nextH)
      }

      const cleanup = () => {
        window.removeEventListener('mousemove', onResizeMove)
        window.removeEventListener('mouseup', cleanup)
      }

      window.addEventListener('mousemove', onResizeMove)
      window.addEventListener('mouseup', cleanup)
    },
    [id, x, y, width, height, minWidth, minHeight, maximized, onFocus, onResize]
  )

  if (minimized) return null

  const safeLeft = maximized ? 0 : Math.max(0, x)
  const safeTop = maximized ? 0 : Math.max(0, y)

  return (
    <div
      ref={windowRef}
      className={`window-chrome flex flex-col select-none ${isActive ? 'active' : ''}`}
      style={{
        position: 'fixed',
        left: safeLeft,
        top: safeTop,
        width,
        height,
        zIndex,
      }}
      onMouseDown={() => onFocus(id)}
      onContextMenu={(e) => e.stopPropagation()}
    >
      {/* Title bar */}
      <div
        className={`title-bar ${isActive ? '' : 'inactive'}`}
        onMouseDown={handleTitleMouseDown}
        onDoubleClick={() => onMaximize(id)}
        title={maximized ? 'Double-click title bar to restore' : 'Double-click title bar to maximize'}
      >
        <PixelIcon name={iconName || appId || 'computer'} size={16} />
        <span className="flex-1 truncate text-[8px]">{title}</span>

        <div className="flex gap-1 ml-1" onMouseDown={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="title-bar-btn"
            onClick={() => onMinimize(id)}
            title="Minimize"
            aria-label="Minimize window"
          >
            <PixelIcon name="minimize" size={12} />
          </button>
          <button
            type="button"
            className="title-bar-btn"
            onClick={() => onMaximize(id)}
            title={maximized ? 'Restore' : 'Maximize'}
            aria-label={maximized ? 'Restore window' : 'Maximize window'}
          >
            <PixelIcon name="maximize" size={12} />
          </button>
          <button
            type="button"
            className="title-bar-btn"
            onClick={() => onClose(id)}
            title="Close"
            aria-label="Close window"
          >
            <PixelIcon name="close" size={12} />
          </button>
        </div>
      </div>

      {/* App content */}
      <div className="window-body flex-1 overflow-hidden relative">{children}</div>

      {/* SE resize grip */}
      {!maximized && (
        <div
          className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize z-10"
          onMouseDown={handleResizeMouseDown}
          title="Drag to resize"
          style={{
            backgroundImage: `
              linear-gradient(135deg, transparent 60%, var(--os-border-dark, #808080) 60%, var(--os-border-dark, #808080) 70%, transparent 70%),
              linear-gradient(135deg, transparent 75%, var(--os-border-dark, #808080) 75%, var(--os-border-dark, #808080) 85%, transparent 85%),
              linear-gradient(135deg, transparent 90%, var(--os-border-dark, #808080) 90%)
            `,
          }}
        />
      )}
    </div>
  )
}
