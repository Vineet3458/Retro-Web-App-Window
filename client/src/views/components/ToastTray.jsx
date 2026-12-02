// components/ToastTray.jsx
// Real-time Win98 notification toast tray
import React from 'react'
import { Z } from '../../constants/zIndex'
import { useOs } from '../../controllers/OsContext'
import { PixelIcon } from './PixelIcon'

function getToastIconName(toast) {
  if (toast.iconName) return toast.iconName
  if (toast.type === 'error') return 'error'
  if (toast.type === 'warning') return 'warning'
  if (toast.type === 'success') return 'check'
  return 'info'
}

export default function ToastTray({ toasts: propToasts, onDismiss: propOnDismiss }) {
  const os = useOs()
  const toasts = propToasts ?? os.toasts
  const dismissToast = propOnDismiss ?? os.dismissToast

  if (!toasts || toasts.length === 0) return null

  return (
    <div
      className="fixed flex flex-col gap-2 pointer-events-none"
      style={{
        right: 12,
        bottom: 44,
        zIndex: Z.TOAST,
        maxWidth: 320,
        width: 'calc(100vw - 24px)',
      }}
      aria-live="polite"
      aria-label="System notifications"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="toast-card pointer-events-auto flex flex-col overflow-hidden"
        >
          <div className="title-bar" style={{ cursor: 'default' }}>
            <PixelIcon name={getToastIconName(toast)} size={16} />
            <span className="flex-1 truncate text-[8px]">
              {toast.title || 'PixelOS 98'}
            </span>
            <button
              type="button"
              className="title-bar-btn"
              onClick={() => dismissToast(toast.id)}
              title="Dismiss notification"
              aria-label="Dismiss notification"
            >
              <PixelIcon name="close" size={12} />
            </button>
          </div>
          {toast.message ? (
            <div
              className="p-2 text-[8px] leading-relaxed break-words"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              {toast.message}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  )
}
