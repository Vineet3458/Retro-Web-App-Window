// views/App.jsx
// The OS shell — wires OsContext, window manager, power states, boot screen, desktop, windows, context menu, toast tray, and taskbar
import React, { useState, useEffect, useCallback } from 'react'
import { useWindowManager, APPS } from '../controllers/useWindowManager'
import { APP_ICON_NAMES } from '../constants/apps'
import { Z } from '../constants/zIndex'
import { useOs } from '../controllers/OsContext'
import Window from './components/Window'
import Taskbar from './components/Taskbar'
import Desktop from './components/Desktop'
import BootScreen from './components/BootScreen'
import ContextMenu from './components/ContextMenu'
import ToastTray from './components/ToastTray'
import { PixelIcon, PixelLogo } from './components/PixelIcon'

// Apps
import About from './apps/About'
import Notepad from './apps/Notepad'
import Paint from './apps/Paint'
import Terminal from './apps/Terminal'
import Minesweeper from './apps/Minesweeper'
import MediaPlayer from './apps/MediaPlayer'
import FileExplorer from './apps/FileExplorer'
import Calculator from './apps/Calculator'
import Settings from './apps/Settings'
import Portfolio from './apps/Portfolio'

function renderApp(win, { onUpdateTitle, onOpenApp, onCloseWindow, onWallpaperChange }) {
  const sharedProps = {
    windowId: win.id,
    launchProps: win.launchProps,
    onUpdateTitle: (newTitle) => onUpdateTitle(win.id, newTitle),
    onOpenApp,
    onClose: () => onCloseWindow(win.id),
  }

  switch (win.appId) {
    case APPS.ABOUT:
      return <About {...sharedProps} />
    case APPS.NOTEPAD:
      return <Notepad {...sharedProps} />
    case APPS.PAINT:
      return <Paint {...sharedProps} width={win.width} height={win.height} />
    case APPS.TERMINAL:
      return <Terminal {...sharedProps} />
    case APPS.MINESWEEPER:
      return <Minesweeper {...sharedProps} />
    case APPS.MEDIA_PLAYER:
      return <MediaPlayer {...sharedProps} />
    case APPS.FILE_EXPLORER:
      return <FileExplorer {...sharedProps} />
    case APPS.CALCULATOR:
      return <Calculator {...sharedProps} />
    case APPS.SETTINGS:
      return <Settings {...sharedProps} onWallpaperChange={onWallpaperChange} />
    case APPS.PORTFOLIO:
      return <Portfolio {...sharedProps} />
    default:
      return <div className="p-4 text-[8px]">Unknown app: {win.appId}</div>
  }
}

export default function App() {
  const {
    settings,
    updateSettings,
    wallpaperStyle,
    toasts,
    dismissToast,
    setActiveApp,
    registerWindowLauncher,
    powerState,
    setPowerState,
    setBooted,
    completeBoot,
  } = useOs()

  const {
    windows,
    activeWindowId,
    openWindow,
    closeWindow,
    focusWindow,
    minimizeWindow,
    maximizeWindow,
    moveWindow,
    resizeWindow,
    updateWindowTitle,
  } = useWindowManager()

  const [contextMenu, setContextMenu] = useState(null)

  // Register global window launcher on OsContext so apps/tray can open windows via useOs().openApp
  useEffect(() => {
    registerWindowLauncher(openWindow)
    return () => registerWindowLauncher(null)
  }, [registerWindowLauncher, openWindow])

  // Sync active application to OsContext for Socket.IO heartbeat presence
  const activeWindow = windows.find((w) => w.id === activeWindowId && !w.minimized) || null
  useEffect(() => {
    setActiveApp(activeWindow ? activeWindow.appId : null)
  }, [activeWindow, setActiveApp])

  // Handle Restarting -> Booting transition
  useEffect(() => {
    if (powerState !== 'restarting') return undefined
    const timer = window.setTimeout(() => {
      if (settings?.skipBoot) {
        completeBoot()
      } else {
        setPowerState('booting')
      }
    }, 1100)
    return () => window.clearTimeout(timer)
  }, [powerState, settings?.skipBoot, completeBoot, setPowerState])

  const handlePowerOn = useCallback(() => {
    setBooted(false)
    if (settings?.skipBoot) {
      completeBoot()
    } else {
      setPowerState('booting')
    }
  }, [settings?.skipBoot, setBooted, completeBoot, setPowerState])

  const handleDesktopRightClick = useCallback((e) => {
    e.preventDefault()
    setContextMenu({ x: e.clientX, y: e.clientY })
  }, [])

  const handleDesktopClick = useCallback(() => {
    setContextMenu(null)
  }, [])

  const handleWallpaperChange = useCallback(
    (wallpaperId) => {
      updateSettings({ wallpaperId })
    },
    [updateSettings]
  )

  if (powerState === 'restarting') {
    return (
      <div
        className="fixed inset-0 flex flex-col items-center justify-center p-4 scanlines"
        style={{ background: '#000000', zIndex: Z.BOOT_SCREEN }}
      >
        <div className="window-chrome p-6 flex flex-col items-center gap-4 text-center" style={{ maxWidth: 360 }}>
          <PixelLogo size={48} />
          <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11 }}>
            Restarting PixelOS 98...
          </div>
          <div className="pixel-progress w-full">
            <div className="pixel-progress-bar" style={{ width: '75%' }} />
          </div>
          <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: 'var(--os-text-muted)' }}>
            Saving session and rebooting kernel...
          </div>
        </div>
      </div>
    )
  }

  if (powerState === 'shutdown') {
    return (
      <div
        className="fixed inset-0 flex flex-col items-center justify-center p-4 scanlines"
        style={{ background: '#000000', zIndex: Z.BOOT_SCREEN }}
      >
        <div className="window-chrome p-6 flex flex-col items-center gap-4 text-center" style={{ maxWidth: 380 }}>
          <PixelLogo size={48} />
          <div
            style={{
              fontFamily: "'Press Start 2P', monospace",
              fontSize: 10,
              color: '#ff6b00',
              lineHeight: 1.6,
            }}
          >
            It is now safe to turn off your computer.
          </div>
          <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: 'var(--os-text-muted)' }}>
            PixelOS 98 session suspended.
          </div>
          <button
            type="button"
            className="pixel-btn mt-1"
            onClick={handlePowerOn}
          >
            <PixelIcon name="restart" size={16} />
            <span>Power On</span>
          </button>
        </div>
      </div>
    )
  }

  if (powerState === 'booting') {
    return <BootScreen onDone={completeBoot} />
  }

  return (
    <div
      className="fixed inset-0 overflow-hidden"
      style={wallpaperStyle}
      onContextMenu={handleDesktopRightClick}
      onMouseDown={handleDesktopClick}
    >
      {/* Desktop */}
      <Desktop onOpen={openWindow} />

      {/* Windows */}
      {windows.map((win) => (
        <Window
          key={win.id}
          {...win}
          isActive={activeWindowId === win.id && !win.minimized}
          iconName={APP_ICON_NAMES[win.appId] || win.appId}
          onClose={closeWindow}
          onFocus={focusWindow}
          onMinimize={minimizeWindow}
          onMaximize={maximizeWindow}
          onMove={moveWindow}
          onResize={resizeWindow}
        >
          {renderApp(win, {
            onUpdateTitle: updateWindowTitle,
            onOpenApp: openWindow,
            onCloseWindow: closeWindow,
            onWallpaperChange: handleWallpaperChange,
          })}
        </Window>
      ))}

      {/* Single Viewport-Clamped Win98 Context Menu */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
          onOpen={openWindow}
        />
      )}

      {/* Real-time Notification Toast Tray */}
      <ToastTray toasts={toasts} onDismiss={dismissToast} />

      {/* Taskbar */}
      <Taskbar
        windows={windows}
        onOpenWindow={openWindow}
        onFocusWindow={focusWindow}
        onMinimizeWindow={minimizeWindow}
        activeWindowId={activeWindowId}
      />
    </div>
  )
}
