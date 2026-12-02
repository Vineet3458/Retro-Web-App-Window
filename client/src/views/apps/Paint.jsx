// apps/Paint.jsx
import React, {
  useRef,
  useState,
  useEffect,
  useCallback,
  useContext,
  useMemo,
} from 'react'
import { OsContext } from '../../controllers/OsContext'
import { usePaintHistory } from '../../controllers/usePaintHistory'
import { useVfsController } from '../../controllers/useVfsController'
import { PALETTES, PALETTE_LABELS } from '../../constants/icons'
import { IMAGE_EXTENSIONS, getExtension } from '../../models/vfsModel'
import PixelIcon from '../components/PixelIcon'

const CANVAS_W = 640
const CANVAS_H = 420
const DEFAULT_SAVE_DIR = '/C:/Pictures'

const COLORS = [
  '#000000', '#808080', '#800000', '#808000', '#008000', '#008080', '#000080', '#800080',
  '#ffffff', '#c0c0c0', '#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff',
  '#ff8040', '#804000', '#80ff00', '#004040', '#0080ff', '#8000ff', '#ff0080', '#ff8080',
]

const TOOLS = [
  { id: 'pencil', title: 'Pencil (1x)' },
  { id: 'brush', title: 'Brush (4x)' },
  { id: 'eraser', title: 'Eraser' },
  { id: 'fill', title: 'Flood Fill' },
  { id: 'line', title: 'Line' },
  { id: 'rect', title: 'Rectangle' },
  { id: 'circle', title: 'Ellipse' },
  { id: 'text', title: 'Text (A)' },
]

const BRUSH_SIZES = [1, 2, 4, 6]

const PIXELIZER_PALETTE_KEYS = ['FULL', 'GAMEBOY', 'CGA', 'NES', 'C64', 'NEON']

function ToolGlyph({ id }) {
  switch (id) {
    case 'pencil':
      return (
        <svg width="14" height="14" viewBox="0 0 14 14" shapeRendering="crispEdges">
          <rect x="9" y="1" width="3" height="3" fill="#ff6b00" />
          <rect x="7" y="3" width="3" height="3" fill="#f8f878" />
          <rect x="5" y="5" width="3" height="3" fill="#f8f878" />
          <rect x="3" y="7" width="3" height="3" fill="#fcbcb0" />
          <rect x="2" y="10" width="2" height="2" fill="#000000" />
        </svg>
      )
    case 'brush':
      return (
        <svg width="14" height="14" viewBox="0 0 14 14" shapeRendering="crispEdges">
          <rect x="8" y="1" width="4" height="4" fill="#0058f8" />
          <rect x="6" y="4" width="3" height="3" fill="#c0c0c0" />
          <rect x="3" y="7" width="4" height="4" fill="#aa5500" />
          <rect x="2" y="10" width="3" height="3" fill="#000000" />
        </svg>
      )
    case 'eraser':
      return (
        <svg width="14" height="14" viewBox="0 0 14 14" shapeRendering="crispEdges">
          <rect x="2" y="4" width="10" height="7" fill="#000000" />
          <rect x="3" y="5" width="8" height="5" fill="#fcbcb0" />
          <rect x="3" y="5" width="4" height="5" fill="#ffffff" />
        </svg>
      )
    case 'fill':
      return (
        <svg width="14" height="14" viewBox="0 0 14 14" shapeRendering="crispEdges">
          <rect x="4" y="2" width="6" height="2" fill="#000000" />
          <rect x="3" y="4" width="7" height="6" fill="#c0c0c0" />
          <rect x="2" y="8" width="2" height="4" fill="#00eaff" />
          <rect x="1" y="11" width="3" height="2" fill="#0058f8" />
        </svg>
      )
    case 'line':
      return (
        <svg width="14" height="14" viewBox="0 0 14 14" shapeRendering="crispEdges">
          <rect x="2" y="10" width="2" height="2" fill="#000000" />
          <rect x="4" y="8" width="2" height="2" fill="#000000" />
          <rect x="6" y="6" width="2" height="2" fill="#000000" />
          <rect x="8" y="4" width="2" height="2" fill="#000000" />
          <rect x="10" y="2" width="2" height="2" fill="#000000" />
        </svg>
      )
    case 'rect':
      return (
        <svg width="14" height="14" viewBox="0 0 14 14" shapeRendering="crispEdges">
          <rect x="2" y="3" width="10" height="8" fill="none" stroke="#000000" strokeWidth="2" />
        </svg>
      )
    case 'circle':
      return (
        <svg width="14" height="14" viewBox="0 0 14 14" shapeRendering="crispEdges">
          <rect x="4" y="2" width="6" height="2" fill="#000000" />
          <rect x="4" y="10" width="6" height="2" fill="#000000" />
          <rect x="2" y="4" width="2" height="6" fill="#000000" />
          <rect x="10" y="4" width="2" height="6" fill="#000000" />
        </svg>
      )
    case 'text':
    default:
      return (
        <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, lineHeight: 1 }}>
          A
        </span>
      )
  }
}

function hexToRgb(hex) {
  const clean = String(hex || '#000000').replace('#', '')
  const normalized =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.padEnd(6, '0')
  return [
    parseInt(normalized.slice(0, 2), 16) || 0,
    parseInt(normalized.slice(2, 4), 16) || 0,
    parseInt(normalized.slice(4, 6), 16) || 0,
  ]
}

function normalizePaintVfsPath(input) {
  let raw = String(input || '').trim().replace(/\\/g, '/').replace(/\/+/g, '/')
  if (!raw) return `${DEFAULT_SAVE_DIR}/artwork.png`
  raw = raw
    .replace(/^\/?C:\s*Drive(?=\/|$)/i, '/C:')
    .replace(/^\/?D:\s*Downloads(?=\/|$)/i, '/D:')
  if (!raw.startsWith('/')) {
    raw = `${DEFAULT_SAVE_DIR}/${raw}`
  }
  if (!raw.toLowerCase().endsWith('.png')) {
    raw = `${raw}.png`
  }
  return raw
}

function findNearestPaletteColor(r, g, b, paletteRgb) {
  if (!paletteRgb) {
    // 6-level uniform quantization fallback when FULL + Dither is selected
    const step = 51
    return [
      Math.round(Math.max(0, Math.min(255, r)) / step) * step,
      Math.round(Math.max(0, Math.min(255, g)) / step) * step,
      Math.round(Math.max(0, Math.min(255, b)) / step) * step,
    ]
  }
  let best = paletteRgb[0]
  let bestDist = Infinity
  for (let i = 0; i < paletteRgb.length; i += 1) {
    const p = paletteRgb[i]
    const dr = r - p[0]
    const dg = g - p[1]
    const db = b - p[2]
    const dist = dr * dr + dg * dg + db * db
    if (dist < bestDist) {
      bestDist = dist
      best = p
    }
  }
  return best
}

function applyRetroPixelizer(sourceImageData, { mode = 'pixel', pixelSize = 8, paletteKey = 'NES' }) {
  const w = sourceImageData.width
  const h = sourceImageData.height
  const src = sourceImageData.data
  const out = new ImageData(w, h)
  const dst = out.data

  const block = Math.max(2, Math.min(24, Math.round(Number(pixelSize) || 8)))
  const cols = Math.ceil(w / block)
  const rows = Math.ceil(h / block)

  const paletteHex = paletteKey !== 'FULL' ? PALETTES[paletteKey] : null
  const paletteRgb = paletteHex ? paletteHex.map(hexToRgb) : null

  // 1. Block-average source pixels into a coarse grid
  const grid = new Float32Array(cols * rows * 4)
  for (let gy = 0; gy < rows; gy += 1) {
    const y0 = gy * block
    const y1 = Math.min(h, y0 + block)
    for (let gx = 0; gx < cols; gx += 1) {
      const x0 = gx * block
      const x1 = Math.min(w, x0 + block)
      let sr = 0
      let sg = 0
      let sb = 0
      let sa = 0
      let count = 0

      for (let py = y0; py < y1; py += 1) {
        const rowBase = py * w
        for (let px = x0; px < x1; px += 1) {
          const i = (rowBase + px) * 4
          sr += src[i]
          sg += src[i + 1]
          sb += src[i + 2]
          sa += src[i + 3]
          count += 1
        }
      }

      const gi = (gy * cols + gx) * 4
      grid[gi] = sr / count
      grid[gi + 1] = sg / count
      grid[gi + 2] = sb / count
      grid[gi + 3] = sa / count
    }
  }

  // 2. Quantize (or Floyd-Steinberg dither) on the coarse grid
  const quantized = new Uint8ClampedArray(cols * rows * 4)
  if (mode === 'dither') {
    const work = new Float32Array(grid)
    const distribute = (nx, ny, er, eg, eb, weight) => {
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) return
      const ni = (ny * cols + nx) * 4
      work[ni] = Math.max(0, Math.min(255, work[ni] + er * weight))
      work[ni + 1] = Math.max(0, Math.min(255, work[ni + 1] + eg * weight))
      work[ni + 2] = Math.max(0, Math.min(255, work[ni + 2] + eb * weight))
    }

    for (let gy = 0; gy < rows; gy += 1) {
      for (let gx = 0; gx < cols; gx += 1) {
        const gi = (gy * cols + gx) * 4
        const oldR = work[gi]
        const oldG = work[gi + 1]
        const oldB = work[gi + 2]
        const [nr, ng, nb] = findNearestPaletteColor(oldR, oldG, oldB, paletteRgb)

        quantized[gi] = nr
        quantized[gi + 1] = ng
        quantized[gi + 2] = nb
        quantized[gi + 3] = 255

        const er = oldR - nr
        const eg = oldG - ng
        const eb = oldB - nb

        distribute(gx + 1, gy, er, eg, eb, 7 / 16)
        distribute(gx - 1, gy + 1, er, eg, eb, 3 / 16)
        distribute(gx, gy + 1, er, eg, eb, 5 / 16)
        distribute(gx + 1, gy + 1, er, eg, eb, 1 / 16)
      }
    }
  } else {
    for (let i = 0; i < cols * rows; i += 1) {
      const gi = i * 4
      const r = grid[gi]
      const g = grid[gi + 1]
      const b = grid[gi + 2]
      if (paletteRgb) {
        const [nr, ng, nb] = findNearestPaletteColor(r, g, b, paletteRgb)
        quantized[gi] = nr
        quantized[gi + 1] = ng
        quantized[gi + 2] = nb
      } else {
        quantized[gi] = Math.round(r)
        quantized[gi + 1] = Math.round(g)
        quantized[gi + 2] = Math.round(b)
      }
      quantized[gi + 3] = 255
    }
  }

  // 3. Render quantized coarse cells back to full bitmap
  for (let gy = 0; gy < rows; gy += 1) {
    const y0 = gy * block
    const y1 = Math.min(h, y0 + block)
    for (let gx = 0; gx < cols; gx += 1) {
      const x0 = gx * block
      const x1 = Math.min(w, x0 + block)
      const gi = (gy * cols + gx) * 4
      const baseR = quantized[gi]
      const baseG = quantized[gi + 1]
      const baseB = quantized[gi + 2]

      for (let py = y0; py < y1; py += 1) {
        const rowBase = py * w
        const isBottomEdge = py === y1 - 1
        const isTopEdge = py === y0
        for (let px = x0; px < x1; px += 1) {
          const di = (rowBase + px) * 4
          if (mode === 'mosaic') {
            const isRightEdge = px === x1 - 1
            const isLeftEdge = px === x0
            if (isBottomEdge || isRightEdge) {
              // 1px dark bevel border
              dst[di] = Math.round(baseR * 0.32)
              dst[di + 1] = Math.round(baseG * 0.32)
              dst[di + 2] = Math.round(baseB * 0.32)
            } else if (block >= 4 && (isTopEdge || isLeftEdge)) {
              dst[di] = Math.min(255, baseR + 28)
              dst[di + 1] = Math.min(255, baseG + 28)
              dst[di + 2] = Math.min(255, baseB + 28)
            } else {
              dst[di] = baseR
              dst[di + 1] = baseG
              dst[di + 2] = baseB
            }
          } else {
            dst[di] = baseR
            dst[di + 1] = baseG
            dst[di + 2] = baseB
          }
          dst[di + 3] = 255
        }
      }
    }
  }

  return out
}

export default function Paint(props) {
  const launchProps = props?.launchProps || props || {}
  const os = useContext(OsContext)
  const {
    allNodes,
    loading: vfsLoading,
    getNode,
    resolvePath,
    saveFileAtPath,
    refreshTree,
  } = useVfsController({ autoLoad: true })

  const {
    canUndo,
    canRedo,
    historyIndex,
    historyLength,
    initHistory,
    pushSnapshot,
    undo,
    redo,
  } = usePaintHistory(30)

  const rootRef = useRef(null)
  const canvasRef = useRef(null)
  const overlayRef = useRef(null)
  const textInputRef = useRef(null)
  const pixelizerPreviewRef = useRef(null)
  const sourceSnapshotRef = useRef(null)
  const loadedLaunchKeyRef = useRef(null)

  const [tool, setTool] = useState('pencil')
  const [color, setColor] = useState('#000000')
  const [bgColor, setBgColor] = useState('#ffffff')
  const [size, setSize] = useState(2)
  const [activeColor, setActiveColor] = useState('fg')
  const [drawing, setDrawing] = useState(false)
  const [start, setStart] = useState(null)
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 })

  const [menuOpen, setMenuOpen] = useState(null)
  const [textBox, setTextBox] = useState(null) // { x, y, value }

  const [currentFile, setCurrentFile] = useState({
    name: 'untitled.png',
    path: `${DEFAULT_SAVE_DIR}/untitled.png`,
  })
  const [statusMsg, setStatusMsg] = useState('Ready (640x420)')

  // Modals
  const [openModalOpen, setOpenModalOpen] = useState(false)
  const [saveModalOpen, setSaveModalOpen] = useState(false)
  const [savePathInput, setSavePathInput] = useState(`${DEFAULT_SAVE_DIR}/artwork.png`)
  const [savingVfs, setSavingVfs] = useState(false)

  // Retro Pixelizer filter modal state
  const [pixelizerOpen, setPixelizerOpen] = useState(false)
  const [pixMode, setPixMode] = useState('pixel')
  const [pixSize, setPixSize] = useState(8)
  const [pixPalette, setPixPalette] = useState('NES')

  const getCtx = useCallback(() => canvasRef.current?.getContext('2d') || null, [])
  const getOverlayCtx = useCallback(() => overlayRef.current?.getContext('2d') || null, [])

  const captureSnapshot = useCallback(() => {
    const ctx = getCtx()
    if (!ctx) return null
    return ctx.getImageData(0, 0, CANVAS_W, CANVAS_H)
  }, [getCtx])

  const applySnapshot = useCallback(
    (snapshot) => {
      const ctx = getCtx()
      if (!ctx || !snapshot) return
      ctx.globalCompositeOperation = 'source-over'
      ctx.putImageData(snapshot, 0, 0)
    },
    [getCtx]
  )

  const clearOverlay = useCallback(() => {
    const octx = getOverlayCtx()
    if (octx) {
      octx.clearRect(0, 0, CANVAS_W, CANVAS_H)
    }
  }, [getOverlayCtx])

  // Initialize blank 640x420 canvas once on mount (never wiped on window resize)
  useEffect(() => {
    const ctx = getCtx()
    if (!ctx) return
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
    initHistory(ctx.getImageData(0, 0, CANVAS_W, CANVAS_H))
  }, [getCtx, initHistory])

  const drawImageContentToCanvas = useCallback(
    (content, label = 'image.png', filePath = null) => {
      if (!content) return
      const img = new Image()
      img.onload = () => {
        const ctx = getCtx()
        if (!ctx) return
        ctx.globalCompositeOperation = 'source-over'
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
        ctx.imageSmoothingEnabled = false

        // Keep exact 1:1 fidelity for full-size Paint PNGs; integer-upscale tiny 16x16 pixel sprites
        if (img.width <= 64 && img.height <= 64) {
          const scale = Math.max(
            1,
            Math.floor(Math.min((CANVAS_W * 0.7) / img.width, (CANVAS_H * 0.7) / img.height))
          )
          const dw = img.width * scale
          const dh = img.height * scale
          const dx = Math.floor((CANVAS_W - dw) / 2)
          const dy = Math.floor((CANVAS_H - dh) / 2)
          ctx.drawImage(img, dx, dy, dw, dh)
        } else if (img.width > CANVAS_W || img.height > CANVAS_H) {
          const ratio = Math.min(CANVAS_W / img.width, CANVAS_H / img.height)
          const dw = Math.round(img.width * ratio)
          const dh = Math.round(img.height * ratio)
          const dx = Math.floor((CANVAS_W - dw) / 2)
          const dy = Math.floor((CANVAS_H - dh) / 2)
          ctx.drawImage(img, dx, dy, dw, dh)
        } else {
          ctx.drawImage(img, 0, 0)
        }

        const snap = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H)
        initHistory(snap)
        const resolvedName = label || 'artwork.png'
        const resolvedPath = filePath || `${DEFAULT_SAVE_DIR}/${resolvedName}`
        setCurrentFile({ name: resolvedName, path: resolvedPath })
        setSavePathInput(resolvedPath)
        setStatusMsg(`Opened ${resolvedName}`)
      }
      img.onerror = () => {
        setStatusMsg('Could not decode image data')
      }
      img.src = content
    },
    [getCtx, initHistory]
  )

  // Support launchProps?.nodeId / launchProps?.fileId / launchProps?.path / launchProps?.filePath
  const targetNodeId = launchProps?.nodeId || launchProps?.fileId || null
  const targetPath = launchProps?.path || launchProps?.filePath || null

  useEffect(() => {
    const launchKey = targetNodeId ? `id:${targetNodeId}` : targetPath ? `path:${targetPath}` : null
    if (!launchKey || loadedLaunchKeyRef.current === launchKey) return
    loadedLaunchKeyRef.current = launchKey

    let cancelled = false
    async function loadFromLaunchProps() {
      try {
        const node = targetNodeId
          ? await getNode(targetNodeId)
          : await resolvePath(normalizePaintVfsPath(targetPath))
        if (cancelled || !node) return
        if (node.content) {
          drawImageContentToCanvas(node.content, node.name, node.path)
        }
      } catch {
        if (!cancelled) {
          setStatusMsg('Failed to load image from VFS')
        }
      }
    }
    loadFromLaunchProps()

    return () => {
      cancelled = true
    }
  }, [targetNodeId, targetPath, getNode, resolvePath, drawImageContentToCanvas])

  const handleUndo = useCallback(() => {
    const applied = undo(applySnapshot)
    if (applied) setStatusMsg('Undo')
  }, [undo, applySnapshot])

  const handleRedo = useCallback(() => {
    const applied = redo(applySnapshot)
    if (applied) setStatusMsg('Redo')
  }, [redo, applySnapshot])

  // Keyboard shortcuts: Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z
  useEffect(() => {
    const onKeyDown = (e) => {
      const activeTag = document.activeElement?.tagName
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(activeTag)) return
      const isFocusedInside = rootRef.current?.contains(document.activeElement)
      const isActiveWindow = os?.activeApp === 'paint'
      if (!isFocusedInside && !isActiveWindow) return

      if (e.ctrlKey || e.metaKey) {
        const key = e.key.toLowerCase()
        if (key === 'z' && !e.shiftKey) {
          e.preventDefault()
          handleUndo()
        } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
          e.preventDefault()
          handleRedo()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleUndo, handleRedo, os?.activeApp])

  // Focus inline text input when opened
  useEffect(() => {
    if (textBox && textInputRef.current) {
      textInputRef.current.focus()
    }
  }, [textBox])

  const getPos = useCallback((e) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    const scaleX = rect.width > 0 ? CANVAS_W / rect.width : 1
    const scaleY = rect.height > 0 ? CANVAS_H / rect.height : 1
    const x = Math.max(0, Math.min(CANVAS_W - 1, Math.round((e.clientX - rect.left) * scaleX)))
    const y = Math.max(0, Math.min(CANVAS_H - 1, Math.round((e.clientY - rect.top) * scaleY)))
    return { x, y }
  }, [])

  // Fast Uint32Array scanline flood fill
  const floodFill = useCallback(
    (startX, startY, fillHex) => {
      const ctx = getCtx()
      if (!ctx) return false
      const sx = Math.max(0, Math.min(CANVAS_W - 1, Math.floor(startX)))
      const sy = Math.max(0, Math.min(CANVAS_H - 1, Math.floor(startY)))
      const imageData = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H)
      const buf32 = new Uint32Array(imageData.data.buffer)

      const [r, g, b] = hexToRgb(fillHex)
      const tmpBytes = new Uint8ClampedArray([r, g, b, 255])
      const fill32 = new Uint32Array(tmpBytes.buffer)[0]
      const target32 = buf32[sy * CANVAS_W + sx]

      if (target32 === fill32) return false

      const stack = [[sx, sy]]
      while (stack.length > 0) {
        const [seedX, y] = stack.pop()
        const rowOffset = y * CANVAS_W
        if (buf32[rowOffset + seedX] !== target32) continue

        let x = seedX
        while (x > 0 && buf32[rowOffset + x - 1] === target32) {
          x -= 1
        }

        let spanAbove = false
        let spanBelow = false

        while (x < CANVAS_W && buf32[rowOffset + x] === target32) {
          buf32[rowOffset + x] = fill32

          if (y > 0) {
            const aboveMatch = buf32[(y - 1) * CANVAS_W + x] === target32
            if (!spanAbove && aboveMatch) {
              stack.push([x, y - 1])
              spanAbove = true
            } else if (spanAbove && !aboveMatch) {
              spanAbove = false
            }
          }

          if (y < CANVAS_H - 1) {
            const belowMatch = buf32[(y + 1) * CANVAS_W + x] === target32
            if (!spanBelow && belowMatch) {
              stack.push([x, y + 1])
              spanBelow = true
            } else if (spanBelow && !belowMatch) {
              spanBelow = false
            }
          }
          x += 1
        }
      }

      ctx.globalCompositeOperation = 'source-over'
      ctx.putImageData(imageData, 0, 0)
      return true
    },
    [getCtx]
  )

  const drawShapeOnCtx = useCallback(
    (targetCtx, shapeTool, p0, p1) => {
      if (!targetCtx || !p0 || !p1) return
      targetCtx.globalCompositeOperation = 'source-over'
      targetCtx.strokeStyle = color
      targetCtx.lineWidth = size
      targetCtx.lineCap = 'square'
      targetCtx.lineJoin = 'miter'

      if (shapeTool === 'line') {
        targetCtx.beginPath()
        targetCtx.moveTo(p0.x, p0.y)
        targetCtx.lineTo(p1.x, p1.y)
        targetCtx.stroke()
      } else if (shapeTool === 'rect') {
        targetCtx.strokeRect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y)
      } else if (shapeTool === 'circle') {
        const rx = Math.abs(p1.x - p0.x) / 2
        const ry = Math.abs(p1.y - p0.y) / 2
        const cx = Math.min(p0.x, p1.x) + rx
        const cy = Math.min(p0.y, p1.y) + ry
        targetCtx.beginPath()
        targetCtx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, 2 * Math.PI)
        targetCtx.stroke()
      }
    },
    [color, size]
  )

  const commitText = useCallback(() => {
    if (!textBox) return
    const value = textBox.value.trim()
    if (value) {
      const ctx = getCtx()
      if (ctx) {
        const fontPx = Math.max(14, size * 4 + 10)
        ctx.globalCompositeOperation = 'source-over'
        ctx.fillStyle = color
        ctx.font = `${fontPx}px "VT323", monospace`
        ctx.textBaseline = 'top'
        ctx.fillText(value, textBox.x, textBox.y)
        const snap = captureSnapshot()
        if (snap) pushSnapshot(snap)
        setStatusMsg(`Text added at (${textBox.x}, ${textBox.y})`)
      }
    }
    setTextBox(null)
  }, [textBox, getCtx, size, color, captureSnapshot, pushSnapshot])

  const startDraw = useCallback(
    (e) => {
      if (e.button !== 0) return
      const pos = getPos(e)
      setCursorPos(pos)
      setMenuOpen(null)

      if (tool === 'text') {
        if (textBox) commitText()
        setTextBox({ x: pos.x, y: pos.y, value: '' })
        return
      }

      if (textBox) commitText()

      const ctx = getCtx()
      if (!ctx) return

      if (tool === 'fill') {
        const changed = floodFill(pos.x, pos.y, color)
        if (changed) {
          const snap = captureSnapshot()
          if (snap) pushSnapshot(snap)
          setStatusMsg(`Filled at (${pos.x}, ${pos.y})`)
        }
        return
      }

      setDrawing(true)
      setStart(pos)

      if (tool === 'pencil' || tool === 'brush' || tool === 'eraser') {
        ctx.globalCompositeOperation = 'source-over'
        ctx.strokeStyle = tool === 'eraser' ? bgColor : color
        ctx.lineWidth = tool === 'brush' ? size * 4 : tool === 'eraser' ? size * 6 : size
        ctx.lineCap = tool === 'eraser' ? 'square' : 'round'
        ctx.lineJoin = 'round'
        ctx.beginPath()
        ctx.moveTo(pos.x, pos.y)
        ctx.lineTo(pos.x + 0.01, pos.y)
        ctx.stroke()
      }
    },
    [tool, textBox, commitText, getPos, getCtx, floodFill, color, bgColor, size, captureSnapshot, pushSnapshot]
  )

  const draw = useCallback(
    (e) => {
      const pos = getPos(e)
      setCursorPos(pos)
      if (!drawing) return

      if (tool === 'pencil' || tool === 'brush' || tool === 'eraser') {
        const ctx = getCtx()
        if (!ctx) return
        ctx.globalCompositeOperation = 'source-over'
        ctx.strokeStyle = tool === 'eraser' ? bgColor : color
        ctx.lineWidth = tool === 'brush' ? size * 4 : tool === 'eraser' ? size * 6 : size
        ctx.lineCap = tool === 'eraser' ? 'square' : 'round'
        ctx.lineJoin = 'round'
        ctx.lineTo(pos.x, pos.y)
        ctx.stroke()
      } else if (tool === 'line' || tool === 'rect' || tool === 'circle') {
        const octx = getOverlayCtx()
        if (!octx || !start) return
        octx.clearRect(0, 0, CANVAS_W, CANVAS_H)
        drawShapeOnCtx(octx, tool, start, pos)
      }
    },
    [drawing, tool, getPos, getCtx, getOverlayCtx, bgColor, color, size, start, drawShapeOnCtx]
  )

  const endDraw = useCallback(
    (e) => {
      if (!drawing) return
      setDrawing(false)
      const pos = getPos(e)
      const ctx = getCtx()
      clearOverlay()

      if (ctx && start && (tool === 'line' || tool === 'rect' || tool === 'circle')) {
        drawShapeOnCtx(ctx, tool, start, pos)
      }

      if (ctx) {
        ctx.beginPath()
        ctx.globalCompositeOperation = 'source-over'
      }

      const snap = captureSnapshot()
      if (snap) pushSnapshot(snap)
      setStart(null)
    },
    [drawing, getPos, getCtx, clearOverlay, start, tool, drawShapeOnCtx, captureSnapshot, pushSnapshot]
  )

  const handleNewCanvas = useCallback(() => {
    const ctx = getCtx()
    if (!ctx) return
    clearOverlay()
    setTextBox(null)
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
    initHistory(ctx.getImageData(0, 0, CANVAS_W, CANVAS_H))
    setCurrentFile({ name: 'untitled.png', path: `${DEFAULT_SAVE_DIR}/untitled.png` })
    setSavePathInput(`${DEFAULT_SAVE_DIR}/artwork.png`)
    setMenuOpen(null)
    setStatusMsg('New 640x420 canvas')
  }, [getCtx, clearOverlay, initHistory])

  const handleDownloadPng = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const link = document.createElement('a')
    link.download = currentFile?.name || 'pixelos-paint.png'
    link.href = canvas.toDataURL('image/png')
    link.click()
    setMenuOpen(null)
    setStatusMsg(`Downloaded ${link.download}`)
  }, [currentFile])

  const handleSaveToVfs = useCallback(
    async (e) => {
      e?.preventDefault()
      const canvas = canvasRef.current
      if (!canvas) return
      const normalizedPath = normalizePaintVfsPath(savePathInput)
      setSavingVfs(true)
      try {
        const dataUrl = canvas.toDataURL('image/png')
        const savedNode = await saveFileAtPath(normalizedPath, dataUrl, {
          mimeType: 'image/png',
          overwrite: true,
        })
        const savedName = savedNode?.name || normalizedPath.split('/').pop()
        const savedPath = savedNode?.path || normalizedPath
        setCurrentFile({ name: savedName, path: savedPath })
        setSavePathInput(savedPath)
        setSaveModalOpen(false)
        setStatusMsg(`Saved to ${savedPath}`)
        os?.playSfx?.('notify')
        os?.pushToast?.({
          title: 'MS Paint',
          message: `Saved ${savedName} to VFS`,
          iconName: 'paint',
        })
      } catch (err) {
        setStatusMsg(err?.message || 'Save failed')
        os?.playSfx?.('error')
      } finally {
        setSavingVfs(false)
      }
    },
    [savePathInput, saveFileAtPath, os]
  )

  const openRetroPixelizer = useCallback(() => {
    const snap = captureSnapshot()
    if (!snap) return
    sourceSnapshotRef.current = snap
    setMenuOpen(null)
    setPixelizerOpen(true)
  }, [captureSnapshot])

  // Render live preview inside Retro Pixelizer modal
  useEffect(() => {
    if (!pixelizerOpen || !sourceSnapshotRef.current || !pixelizerPreviewRef.current) return
    const previewCanvas = pixelizerPreviewRef.current
    const pctx = previewCanvas.getContext('2d')
    if (!pctx) return
    const processed = applyRetroPixelizer(sourceSnapshotRef.current, {
      mode: pixMode,
      pixelSize: pixSize,
      paletteKey: pixPalette,
    })
    pctx.putImageData(processed, 0, 0)
  }, [pixelizerOpen, pixMode, pixSize, pixPalette])

  const handleApplyPixelizer = useCallback(() => {
    if (!sourceSnapshotRef.current) return
    const processed = applyRetroPixelizer(sourceSnapshotRef.current, {
      mode: pixMode,
      pixelSize: pixSize,
      paletteKey: pixPalette,
    })
    applySnapshot(processed)
    pushSnapshot(processed)
    setPixelizerOpen(false)
    setStatusMsg(`Applied Retro Pixelizer (${pixMode}, ${pixSize}px, ${pixPalette})`)
    os?.playSfx?.('click')
  }, [pixMode, pixSize, pixPalette, applySnapshot, pushSnapshot, os])

  const vfsImageNodes = useMemo(() => {
    return (allNodes || []).filter((n) => {
      if (n.type !== 'file' || n.isTrashed) return false
      const ext = (n.extension || getExtension(n.name) || '').toLowerCase()
      return IMAGE_EXTENSIONS.has(ext) || String(n.mimeType || '').startsWith('image/')
    })
  }, [allNodes])

  const handleOpenVfsNode = useCallback(
    async (node) => {
      try {
        const fullNode = node.content ? node : await getNode(node.id)
        if (fullNode?.content) {
          drawImageContentToCanvas(fullNode.content, fullNode.name, fullNode.path)
          setOpenModalOpen(false)
        } else {
          setStatusMsg('Selected file has no image data')
        }
      } catch (err) {
        setStatusMsg(err?.message || 'Failed to open image')
      }
    },
    [getNode, drawImageContentToCanvas]
  )

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      className="flex flex-col h-full bg-[#c0c0c0] outline-none relative"
      style={{ userSelect: 'none' }}
    >
      {/* Menu Bar */}
      <div className="menu-bar relative items-center">
        <div
          className={`menu-item ${menuOpen === 'File' ? 'active' : ''}`}
          onClick={() => setMenuOpen(menuOpen === 'File' ? null : 'File')}
        >
          File
        </div>
        <div
          className={`menu-item ${menuOpen === 'Edit' ? 'active' : ''}`}
          onClick={() => setMenuOpen(menuOpen === 'Edit' ? null : 'Edit')}
        >
          Edit
        </div>
        <div
          className={`menu-item ${menuOpen === 'Image' ? 'active' : ''}`}
          onClick={() => setMenuOpen(menuOpen === 'Image' ? null : 'Image')}
        >
          Image
        </div>
        <div
          className={`menu-item ${menuOpen === 'Colors' ? 'active' : ''}`}
          onClick={() => setMenuOpen(menuOpen === 'Colors' ? null : 'Colors')}
        >
          Colors
        </div>

        {/* Quick Undo / Redo / Retro Pixelizer / Save toolbar shortcuts */}
        <div className="ml-auto flex items-center gap-1 pr-1">
          <button
            className="pixel-btn"
            style={{ padding: '2px 6px', fontSize: 7 }}
            disabled={!canUndo}
            onClick={handleUndo}
            title="Undo (Ctrl+Z)"
          >
            Undo
          </button>
          <button
            className="pixel-btn"
            style={{ padding: '2px 6px', fontSize: 7 }}
            disabled={!canRedo}
            onClick={handleRedo}
            title="Redo (Ctrl+Y)"
          >
            Redo
          </button>
          <button
            className="pixel-btn"
            style={{ padding: '2px 6px', fontSize: 7 }}
            onClick={openRetroPixelizer}
            title="Open Retro Pixelizer Filter"
          >
            <PixelIcon name="paint" size={12} />
            Pixelizer
          </button>
          <button
            className="pixel-btn"
            style={{ padding: '2px 6px', fontSize: 7 }}
            onClick={() => {
              setSavePathInput(currentFile?.path || `${DEFAULT_SAVE_DIR}/artwork.png`)
              setSaveModalOpen(true)
            }}
            title="Save PNG to VFS"
          >
            <PixelIcon name="save" size={12} />
            Save
          </button>
        </div>

        {menuOpen === 'File' && (
          <div
            className="dropdown-menu"
            style={{ top: '100%', left: 2 }}
            onMouseLeave={() => setMenuOpen(null)}
          >
            <div className="dropdown-item" onClick={handleNewCanvas}>
              <PixelIcon name="new_file" size={14} /> New (640x420)
            </div>
            <div
              className="dropdown-item"
              onClick={() => {
                setMenuOpen(null)
                refreshTree({ silent: true })
                setOpenModalOpen(true)
              }}
            >
              <PixelIcon name="folder_open" size={14} /> Open PNG from VFS...
            </div>
            <div
              className="dropdown-item"
              onClick={() => {
                setMenuOpen(null)
                setSavePathInput(currentFile?.path || `${DEFAULT_SAVE_DIR}/artwork.png`)
                setSaveModalOpen(true)
              }}
            >
              <PixelIcon name="save" size={14} /> Save to /C:/Pictures...
            </div>
            <div className="dropdown-divider" />
            <div className="dropdown-item" onClick={handleDownloadPng}>
              <PixelIcon name="file_image" size={14} /> Download PNG
            </div>
          </div>
        )}

        {menuOpen === 'Edit' && (
          <div
            className="dropdown-menu"
            style={{ top: '100%', left: 42 }}
            onMouseLeave={() => setMenuOpen(null)}
          >
            <div
              className={`dropdown-item ${!canUndo ? 'disabled' : ''}`}
              onClick={() => {
                if (canUndo) handleUndo()
                setMenuOpen(null)
              }}
            >
              Undo (Ctrl+Z)
            </div>
            <div
              className={`dropdown-item ${!canRedo ? 'disabled' : ''}`}
              onClick={() => {
                if (canRedo) handleRedo()
                setMenuOpen(null)
              }}
            >
              Redo (Ctrl+Y)
            </div>
            <div className="dropdown-divider" />
            <div className="dropdown-item" onClick={handleNewCanvas}>
              Clear Canvas
            </div>
          </div>
        )}

        {menuOpen === 'Image' && (
          <div
            className="dropdown-menu"
            style={{ top: '100%', left: 82 }}
            onMouseLeave={() => setMenuOpen(null)}
          >
            <div className="dropdown-item" onClick={openRetroPixelizer}>
              <PixelIcon name="paint" size={14} /> Retro Pixelizer...
            </div>
          </div>
        )}

        {menuOpen === 'Colors' && (
          <div
            className="dropdown-menu"
            style={{ top: '100%', left: 130 }}
            onMouseLeave={() => setMenuOpen(null)}
          >
            <div
              className="dropdown-item"
              onClick={() => {
                setColor(bgColor)
                setBgColor(color)
                setMenuOpen(null)
              }}
            >
              Swap FG / BG Colors
            </div>
          </div>
        )}

        {menuOpen && (
          <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(null)} />
        )}
      </div>

      {/* Main Workspace */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Tool Strip */}
        <div className="flex flex-col items-center gap-1 p-1.5 w-16 flex-shrink-0 border-r border-[#808080] bg-[#c0c0c0] overflow-y-auto">
          <div className="grid grid-cols-2 gap-1 w-full">
            {TOOLS.map((t) => (
              <button
                key={t.id}
                className={`pixel-btn ${tool === t.id ? 'pressed' : ''}`}
                style={{ padding: 0, width: 24, height: 24 }}
                onClick={() => {
                  if (textBox) commitText()
                  setTool(t.id)
                }}
                title={t.title}
              >
                <ToolGlyph id={t.id} />
              </button>
            ))}
          </div>

          <div className="w-full border-t border-[#808080] border-b border-b-white my-1" />

          {/* Square Pixel Size Selector */}
          <div
            className="text-center mb-0.5"
            style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 6, color: '#000' }}
          >
            SIZE
          </div>
          <div className="grid grid-cols-2 gap-1 w-full">
            {BRUSH_SIZES.map((s) => (
              <button
                key={s}
                type="button"
                className={`pixel-btn ${size === s ? 'pressed' : ''}`}
                style={{ padding: 0, width: 24, height: 24 }}
                onClick={() => setSize(s)}
                title={`${s}px stroke`}
              >
                <span
                  style={{
                    display: 'block',
                    width: s * 2 + 2,
                    height: s * 2 + 2,
                    background: '#000000',
                  }}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Fixed 640x420 Canvas inside Scrollable #808080 Viewport */}
        <div className="flex-1 overflow-auto p-2 bg-[#808080]">
          <div
            className="pixel-border-in relative inline-block bg-white cursor-crosshair"
            style={{ width: CANVAS_W + 4, height: CANVAS_H + 4 }}
          >
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className="block bg-white"
              style={{ width: CANVAS_W, height: CANVAS_H, imageRendering: 'pixelated' }}
              onMouseDown={startDraw}
              onMouseMove={draw}
              onMouseUp={endDraw}
              onMouseLeave={(e) => {
                if (drawing) endDraw(e)
              }}
            />
            <canvas
              ref={overlayRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className="absolute top-0 left-0 pointer-events-none"
              style={{ width: CANVAS_W, height: CANVAS_H, imageRendering: 'pixelated' }}
            />

            {/* Inline Text Tool Floating Input */}
            {textBox && (
              <div
                className="absolute z-20 flex items-center gap-1 p-0.5 bg-[#c0c0c0] pixel-border-out"
                style={{
                  left: Math.max(0, Math.min(textBox.x, CANVAS_W - 190)),
                  top: Math.max(0, Math.min(textBox.y, CANVAS_H - 30)),
                }}
                onMouseDown={(e) => e.stopPropagation()}
              >
                <input
                  ref={textInputRef}
                  type="text"
                  className="pixel-input"
                  style={{
                    width: 130,
                    fontFamily: "'VT323', monospace",
                    fontSize: 16,
                    color,
                    padding: '1px 4px',
                  }}
                  placeholder="Type text..."
                  value={textBox.value}
                  onChange={(e) => setTextBox((prev) => ({ ...prev, value: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      commitText()
                    } else if (e.key === 'Escape') {
                      e.preventDefault()
                      setTextBox(null)
                    }
                  }}
                />
                <button
                  type="button"
                  className="pixel-btn"
                  style={{ padding: '2px 5px', fontSize: 7 }}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={commitText}
                >
                  OK
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Color Palette & Status Strip */}
      <div className="flex items-center justify-between gap-2 p-1.5 border-t border-[#808080] bg-[#c0c0c0]">
        <div className="flex items-center gap-2">
          {/* Active FG/BG Swatches */}
          <div className="relative w-9 h-9 flex-shrink-0 pixel-border-in bg-[#dfdfdf]">
            <div
              className="absolute bottom-1 right-1 w-4 h-4 pixel-border-out cursor-pointer"
              style={{
                background: bgColor,
                outline: activeColor === 'bg' ? '1px solid #000080' : 'none',
              }}
              onClick={() => setActiveColor('bg')}
              title={`Background: ${bgColor}`}
            />
            <div
              className="absolute top-1 left-1 w-4 h-4 pixel-border-out cursor-pointer"
              style={{
                background: color,
                zIndex: 1,
                outline: activeColor === 'fg' ? '1px solid #000080' : 'none',
              }}
              onClick={() => setActiveColor('fg')}
              title={`Foreground: ${color}`}
            />
          </div>

          {/* 24-Color Swatch Grid */}
          <div className="grid grid-cols-12 gap-px p-0.5 pixel-border-in bg-[#808080]">
            {COLORS.map((c) => (
              <div
                key={c}
                className="w-4 h-4 cursor-pointer"
                style={{
                  background: c,
                  border: '1px solid #404040',
                }}
                onClick={() => (activeColor === 'fg' ? setColor(c) : setBgColor(c))}
                onContextMenu={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  if (activeColor === 'bg') setColor(c)
                  else setBgColor(c)
                }}
                title={`${c} (Left: FG, Right: BG)`}
              />
            ))}
          </div>
        </div>

        <div
          className="pixel-border-in px-2 py-1 flex items-center gap-3 flex-1 justify-end overflow-hidden"
          style={{ fontFamily: "'VT323', monospace", fontSize: 15, color: '#000' }}
        >
          <span className="truncate">{statusMsg}</span>
          <span>
            {cursorPos.x},{cursorPos.y}
          </span>
          <span>
            {CANVAS_W}x{CANVAS_H}
          </span>
          <span>
            Hist:{historyIndex + 1}/{historyLength}
          </span>
        </div>
      </div>

      {/* Open PNG from VFS Modal */}
      {openModalOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center bg-black/45 z-50 p-3"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpenModalOpen(false)
          }}
        >
          <div className="window-chrome w-full max-w-md flex flex-col">
            <div className="title-bar cursor-default">
              <PixelIcon name="folder_open" size={14} />
              <span className="flex-1">Open PNG from Virtual File System</span>
              <button
                type="button"
                className="title-bar-btn"
                onClick={() => setOpenModalOpen(false)}
              >
                <PixelIcon name="close" size={10} />
              </button>
            </div>
            <div className="p-3 flex flex-col gap-2 bg-[#c0c0c0]">
              <div className="flex items-center justify-between">
                <span style={{ fontFamily: "'Press Start 2P'", fontSize: 7 }}>
                  Image Files ({vfsImageNodes.length})
                </span>
                <button
                  type="button"
                  className="pixel-btn"
                  style={{ padding: '2px 6px', fontSize: 7 }}
                  onClick={() => refreshTree({ silent: false })}
                >
                  <PixelIcon name="refresh" size={12} /> Refresh
                </button>
              </div>
              <div className="pixel-border-in bg-white max-h-56 overflow-y-auto p-1">
                {vfsLoading && vfsImageNodes.length === 0 ? (
                  <div className="p-3 text-center" style={{ fontFamily: "'VT323'", fontSize: 16 }}>
                    Loading VFS files...
                  </div>
                ) : vfsImageNodes.length === 0 ? (
                  <div className="p-3 text-center" style={{ fontFamily: "'VT323'", fontSize: 16 }}>
                    No image files found in VFS.
                  </div>
                ) : (
                  vfsImageNodes.map((node) => (
                    <div
                      key={node.id}
                      className="flex items-center gap-2 px-2 py-1.5 cursor-pointer hover:bg-[#000080] hover:text-white"
                      onClick={() => handleOpenVfsNode(node)}
                    >
                      <PixelIcon name="file_image" size={16} />
                      <div className="flex-1 min-w-0">
                        <div
                          className="truncate"
                          style={{ fontFamily: "'Press Start 2P'", fontSize: 7 }}
                        >
                          {node.name}
                        </div>
                        <div className="truncate opacity-75" style={{ fontFamily: "'VT323'", fontSize: 14 }}>
                          {node.path}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  className="pixel-btn"
                  onClick={() => setOpenModalOpen(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Save PNG to VFS Modal */}
      {saveModalOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center bg-black/45 z-50 p-3"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSaveModalOpen(false)
          }}
        >
          <div className="window-chrome w-full max-w-md flex flex-col">
            <div className="title-bar cursor-default">
              <PixelIcon name="save" size={14} />
              <span className="flex-1">Save PNG to VFS</span>
              <button
                type="button"
                className="title-bar-btn"
                onClick={() => setSaveModalOpen(false)}
              >
                <PixelIcon name="close" size={10} />
              </button>
            </div>
            <form onSubmit={handleSaveToVfs} className="p-3 flex flex-col gap-3 bg-[#c0c0c0]">
              <div>
                <label
                  className="block mb-1"
                  style={{ fontFamily: "'Press Start 2P'", fontSize: 7 }}
                >
                  Destination Path (/C:/Pictures/*.png)
                </label>
                <input
                  type="text"
                  className="pixel-input"
                  value={savePathInput}
                  onChange={(e) => setSavePathInput(e.target.value)}
                  placeholder="/C:/Pictures/artwork.png"
                  autoFocus
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="pixel-btn"
                  onClick={() => setSaveModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="pixel-btn" disabled={savingVfs}>
                  {savingVfs ? 'Saving...' : 'Save PNG'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Retro Pixelizer Filter Modal */}
      {pixelizerOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center bg-black/55 z-50 p-3"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPixelizerOpen(false)
          }}
        >
          <div className="window-chrome w-full max-w-xl flex flex-col">
            <div className="title-bar cursor-default">
              <PixelIcon name="paint" size={14} />
              <span className="flex-1">Retro Pixelizer Filter</span>
              <button
                type="button"
                className="title-bar-btn"
                onClick={() => setPixelizerOpen(false)}
              >
                <PixelIcon name="close" size={10} />
              </button>
            </div>

            <div className="p-3 flex flex-col gap-3 bg-[#c0c0c0]">
              {/* Preview */}
              <div className="pixel-border-in bg-[#101018] p-2 flex items-center justify-center">
                <canvas
                  ref={pixelizerPreviewRef}
                  width={CANVAS_W}
                  height={CANVAS_H}
                  style={{
                    width: 320,
                    height: 210,
                    imageRendering: 'pixelated',
                    background: '#fff',
                  }}
                />
              </div>

              {/* Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Mode */}
                <div className="pixel-border-in p-2 bg-[#dfdfdf]">
                  <div
                    className="mb-1.5"
                    style={{ fontFamily: "'Press Start 2P'", fontSize: 7 }}
                  >
                    FILTER MODE
                  </div>
                  <div className="flex gap-1">
                    {[
                      { id: 'pixel', label: 'Pixel' },
                      { id: 'dither', label: 'Dither' },
                      { id: 'mosaic', label: 'Mosaic' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className={`pixel-btn flex-1 ${pixMode === m.id ? 'pressed' : ''}`}
                        onClick={() => setPixMode(m.id)}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Block Pixel Size */}
                <div className="pixel-border-in p-2 bg-[#dfdfdf]">
                  <div
                    className="flex justify-between mb-1.5"
                    style={{ fontFamily: "'Press Start 2P'", fontSize: 7 }}
                  >
                    <span>PIXEL SIZE</span>
                    <span>{pixSize}px</span>
                  </div>
                  <input
                    type="range"
                    min="2"
                    max="24"
                    step="1"
                    value={pixSize}
                    onChange={(e) => setPixSize(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </div>
              </div>

              {/* Palette Quantization */}
              <div className="pixel-border-in p-2 bg-[#dfdfdf]">
                <div
                  className="mb-1.5"
                  style={{ fontFamily: "'Press Start 2P'", fontSize: 7 }}
                >
                  PALETTE QUANTIZATION
                </div>
                <div className="flex flex-wrap gap-1 mb-2">
                  {PIXELIZER_PALETTE_KEYS.map((key) => (
                    <button
                      key={key}
                      type="button"
                      className={`pixel-btn ${pixPalette === key ? 'pressed' : ''}`}
                      onClick={() => setPixPalette(key)}
                    >
                      {key === 'FULL' ? 'Full RGB' : PALETTE_LABELS[key] || key}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1 min-h-[16px]">
                  {pixPalette === 'FULL' ? (
                    <span style={{ fontFamily: "'VT323', monospace", fontSize: 15 }}>
                      Original RGB colors preserved (6-level RGB when Dither is active).
                    </span>
                  ) : (
                    (PALETTES[pixPalette] || []).map((hex) => (
                      <span
                        key={hex}
                        className="w-5 h-4 inline-block pixel-border-out"
                        style={{ background: hex }}
                        title={hex}
                      />
                    ))
                  )}
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="pixel-btn"
                  onClick={() => setPixelizerOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="pixel-btn"
                  onClick={handleApplyPixelizer}
                >
                  <PixelIcon name="check" size={12} /> Apply Filter
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
