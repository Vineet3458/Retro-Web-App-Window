// The draggable, resizable window chrome — everything runs through here
import React, { useRef, useCallback } from 'react'

export default function Window({
  id, title, x, y, width, height, zIndex,
  minimized, maximized,
  onClose, onFocus, onMinimize, onMaximize,
  onMove, onResize,
  isActive, icon,
  children,
}) {
  const windowRef = useRef(null)

  // Attach move/up listeners to window so dragging outside the element still works
  const handleTitleMouseDown = useCallback((e) => {
    if (maximized || e.button !== 0) return
    onFocus(id)

    const originX = e.clientX - x
    const originY = e.clientY - y

    const onMove = (e) => {
      onMove
      const nx = Math.max(0, Math.min(e.clientX - originX, window.innerWidth  - width))
      const ny = Math.max(0, Math.min(e.clientY - originY, window.innerHeight - 76))
      onMove(id, nx, ny)
    }
    const cleanup = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup',   cleanup)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup',   cleanup)
  }, [id, x, y, width, maximized, onFocus, onMove])

  const handleResizeMouseDown = useCallback((e) => {
    if (maximized) return
    e.preventDefault()
    e.stopPropagation()

    const startX = e.clientX, startW = width
    const startY = e.clientY, startH = height

    const onResizeMove = (e) => {
      onResize(
        id,
        Math.max(200, startW + e.clientX - startX),
        Math.max(150, startH + e.clientY - startY)
      )
    }
    const cleanup = () => {
      window.removeEventListener('mousemove', onResizeMove)
      window.removeEventListener('mouseup',   cleanup)
    }
    window.addEventListener('mousemove', onResizeMove)
    window.addEventListener('mouseup',   cleanup)
  }, [id, width, height, maximized, onResize])

  if (minimized) return null

  return (
    <div
      ref={windowRef}
      className={`window-chrome flex flex-col select-none ${isActive ? '' : 'opacity-90'}`}
      style={{ position: 'fixed', left: x, top: y, width, height, zIndex }}
      onMouseDown={() => onFocus(id)}
    >
      {/* Title bar */}
      <div
        className={`title-bar ${isActive ? '' : 'inactive'}`}
        onMouseDown={handleTitleMouseDown}
        onDoubleClick={() => onMaximize(id)}
      >
        <span className="text-xs flex-shrink-0">{icon || '🖥️'}</span>
        <span className="flex-1 truncate text-[8px]">{title}</span>

        <div className="flex gap-1 ml-1" onMouseDown={e => e.stopPropagation()}>
          <button className="title-bar-btn hover:bg-gray-300" onClick={() => onMinimize(id)} title="Minimize">
            <span className="block w-2 h-px bg-black mt-1" />
          </button>
          <button className="title-bar-btn hover:bg-gray-300" onClick={() => onMaximize(id)} title="Maximize">
            <span className="block w-2 h-2 border border-black" />
          </button>
          <button className="title-bar-btn hover:bg-red-400" onClick={() => onClose(id)} title="Close">
            <span className="block font-bold leading-none text-[10px]">✕</span>
          </button>
        </div>
      </div>

      {/* App content */}
      <div className="flex-1 overflow-hidden relative bg-[#c0c0c0]">
        {children}
      </div>

      {/* SE resize grip */}
      {!maximized && (
        <div
          className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize z-10"
          onMouseDown={handleResizeMouseDown}
          style={{
            backgroundImage: `
              linear-gradient(135deg, transparent 60%, #808080 60%, #808080 70%, transparent 70%),
              linear-gradient(135deg, transparent 75%, #808080 75%, #808080 85%, transparent 85%),
              linear-gradient(135deg, transparent 90%, #808080 90%)
            `,
          }}
        />
      )}
    </div>
  )
}
