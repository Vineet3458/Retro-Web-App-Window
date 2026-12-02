// components/Desktop.jsx
// Unified Win98 desktop shell with PixelIcon grid, OsContext wallpaper, and optional CRT scanlines
import React, { useState } from 'react'
import { DESKTOP_APPS } from '../../constants/apps'
import { Z } from '../../constants/zIndex'
import { useOs } from '../../controllers/OsContext'
import { PixelIcon } from './PixelIcon'

export default function Desktop({ onOpen }) {
  const { wallpaperStyle, settings, playSfx } = useOs()
  const [selected, setSelected] = useState(null)

  const iconSize = settings?.desktopIconSize === 'large' ? 40 : 32
  const showScanlines = settings?.crtScanlines !== false

  const handleSelect = (e, appId) => {
    e.stopPropagation()
    setSelected(appId)
    playSfx('click')
  }

  const handleLaunch = (e, appId) => {
    e.stopPropagation()
    setSelected(null)
    onOpen(appId)
  }

  return (
    <div
      className="absolute inset-0"
      style={{
        ...wallpaperStyle,
        paddingBottom: 36,
        imageRendering: 'pixelated',
        zIndex: Z.WALLPAPER,
      }}
      onClick={() => setSelected(null)}
    >
      {/* Subtle CRT scanline overlay */}
      {showScanlines && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            zIndex: Z.SCANLINES,
            background:
              'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,var(--os-scanline-alpha, 0.06)) 2px, rgba(0,0,0,var(--os-scanline-alpha, 0.06)) 4px)',
          }}
        />
      )}

      {/* Desktop Icons Grid */}
      <div
        className="flex flex-col flex-wrap content-start gap-2 p-3 h-full"
        style={{ position: 'relative', zIndex: Z.DESKTOP_ICONS, maxWidth: '100%' }}
      >
        {DESKTOP_APPS.map((app) => {
          const isSelected = selected === app.id
          return (
            <button
              key={app.id}
              type="button"
              className={`desktop-icon border-0 bg-transparent ${isSelected ? 'selected' : ''}`}
              onClick={(e) => handleSelect(e, app.id)}
              onDoubleClick={(e) => handleLaunch(e, app.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  handleLaunch(e, app.id)
                }
              }}
              aria-label={app.title}
            >
              <div
                className="flex items-center justify-center"
                style={{ width: 40, height: 36 }}
              >
                <PixelIcon
                  name={app.iconName}
                  size={iconSize}
                  selected={isSelected}
                  title={app.title}
                />
              </div>
              <span
                className="icon-label"
                style={{ whiteSpace: 'pre-wrap', textAlign: 'center' }}
              >
                {app.desktopLabel}
              </span>
            </button>
          )
        })}
      </div>

      {/* Desktop Watermark */}
      <div
        className="absolute bottom-12 right-4 text-right pointer-events-none select-none"
        style={{
          color: 'var(--os-icon-label, #ffffff)',
          fontFamily: "'Press Start 2P', monospace",
          fontSize: 8,
          lineHeight: 1.8,
          opacity: 0.3,
          zIndex: Z.WATERMARK,
          textShadow: '1px 1px 0 #000000',
        }}
      >
        <div>PixelOS 98</div>
        <div>BTech Final Year</div>
        <div>MERN + MVC Showcase</div>
      </div>
    </div>
  )
}
