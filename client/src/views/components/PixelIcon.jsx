import React, { useMemo } from 'react'
import {
  FALLBACK_SPRITE,
  ICON_SPRITES,
  resolveIconName,
} from '../../constants/icons.js'

const SIZE_PRESETS = {
  sm: 16,
  md: 32,
  lg: 48,
  xl: 64,
}

function normalizeSize(size) {
  if (typeof size === 'number' && Number.isFinite(size) && size > 0) {
    return Math.round(size)
  }
  if (typeof size === 'string') {
    const preset = SIZE_PRESETS[size.trim().toLowerCase()]
    if (preset) return preset
    const parsed = Number(size)
    if (Number.isFinite(parsed) && parsed > 0) return Math.round(parsed)
  }
  return 16
}

/**
 * Compute Win98-style 50% checkerboard selection pixels (`#000080`) over
 * every opaque pixel of the 16x16 sprite using pure integer 1x1 rects.
 */
function buildSelectionDither(rects) {
  const dither = []
  for (let i = 0; i < rects.length; i++) {
    const { x, y, w, h } = rects[i]
    for (let py = y; py < y + h; py++) {
      for (let px = x; px < x + w; px++) {
        if ((px + py) % 2 === 0) {
          dither.push({ x: px, y: py })
        }
      }
    }
  }
  return dither
}

/**
 * Crisp 16x16 integer-grid SVG pixel-art icon component.
 * Uses integer `<rect>` primitives exclusively with `shapeRendering="crispEdges"`
 * and `imageRendering: 'pixelated'` so 16/32/48px scaling stays razor-sharp.
 */
export function PixelIcon({
  name,
  size = 16,
  className = '',
  style = {},
  selected = false,
  title,
  ...rest
}) {
  const resolvedName = resolveIconName(name)
  const rects = resolvedName ? ICON_SPRITES[resolvedName] : FALLBACK_SPRITE
  const pixelSize = normalizeSize(size)

  const selectionRects = useMemo(
    () => (selected ? buildSelectionDither(rects) : null),
    [selected, rects]
  )

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 16 16"
      width={pixelSize}
      height={pixelSize}
      shapeRendering="crispEdges"
      className={className}
      data-icon={resolvedName || 'unknown'}
      role="img"
      aria-label={title || resolvedName || 'icon'}
      style={{
        display: 'inline-block',
        flexShrink: 0,
        imageRendering: 'pixelated',
        shapeRendering: 'crispEdges',
        verticalAlign: 'middle',
        ...style,
      }}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {rects.map((r, idx) => (
        <rect
          key={idx}
          x={r.x}
          y={r.y}
          width={r.w}
          height={r.h}
          fill={r.fill}
        />
      ))}
      {selectionRects &&
        selectionRects.map((p, idx) => (
          <rect
            key={`sel-${idx}`}
            x={p.x}
            y={p.y}
            width={1}
            height={1}
            fill="#000080"
            fillOpacity={0.55}
          />
        ))}
    </svg>
  )
}

/**
 * PixelOS 98 brand logo helper supporting 16 / 32 / 48px integer scaling.
 */
export function PixelLogo({
  size = 48,
  variant = 'logo',
  className = '',
  style = {},
  selected = false,
  title = 'PixelOS 98',
  ...rest
}) {
  const iconName = variant === 'start' ? 'start_logo' : 'pixelos_logo'
  return (
    <PixelIcon
      name={iconName}
      size={size}
      className={className}
      style={style}
      selected={selected}
      title={title}
      {...rest}
    />
  )
}

export default PixelIcon
