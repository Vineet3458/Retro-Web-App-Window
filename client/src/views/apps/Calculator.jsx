// apps/Calculator.jsx
import React, { useState, useCallback, useEffect, useRef, useContext } from 'react'
import { OsContext } from '../../controllers/OsContext'

function calculate(a, b, op) {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 'Error'
  let res
  switch (op) {
    case '+':
      res = a + b
      break
    case '-':
      res = a - b
      break
    case '×':
      res = a * b
      break
    case '÷':
      if (b === 0) return 'Error'
      res = a / b
      break
    case '%':
      if (b === 0) return 'Error'
      res = a % b
      break
    default:
      res = b
  }
  if (!Number.isFinite(res)) return 'Error'
  return parseFloat(res.toFixed(10))
}

function isEditableElement(target) {
  if (!target || typeof target !== 'object') return false
  const tag = String(target.tagName || '').toUpperCase()
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(target.isContentEditable)
}

export default function Calculator() {
  const os = useContext(OsContext)
  const rootRef = useRef(null)

  const [display, setDisplay] = useState('0')
  const [prev, setPrev] = useState(null)
  const [op, setOp] = useState(null)
  const [newNum, setNewNum] = useState(true)
  const [memory, setMemory] = useState(0)
  const [history, setHistory] = useState([])

  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true })
  }, [])

  const pressNum = useCallback(
    (n) => {
      if (newNum || display === 'Error') {
        setDisplay(String(n))
        setNewNum(false)
      } else {
        setDisplay((d) => (d.length >= 12 ? d : d === '0' ? String(n) : d + n))
      }
    },
    [newNum, display]
  )

  const pressDot = useCallback(() => {
    if (newNum || display === 'Error') {
      setDisplay('0.')
      setNewNum(false)
      return
    }
    if (!display.includes('.')) {
      setDisplay((d) => `${d}.`)
    }
  }, [newNum, display])

  const pressOp = useCallback(
    (nextOp) => {
      if (display === 'Error') {
        os?.playSfx?.('error')
        return
      }
      const cur = parseFloat(display)
      if (!Number.isFinite(cur)) {
        setDisplay('Error')
        setPrev(null)
        setOp(null)
        setNewNum(true)
        return
      }
      if (prev !== null && op !== null && !newNum) {
        const result = calculate(prev, cur, op)
        setDisplay(String(result))
        if (result === 'Error') {
          os?.playSfx?.('error')
          setPrev(null)
          setOp(null)
          setNewNum(true)
          return
        }
        setPrev(result)
      } else {
        setPrev(cur)
      }
      setOp(nextOp)
      setNewNum(true)
    },
    [display, prev, op, newNum, os]
  )

  const pressEquals = useCallback(() => {
    if (op === null || prev === null) return
    if (display === 'Error') {
      os?.playSfx?.('error')
      setPrev(null)
      setOp(null)
      setNewNum(true)
      return
    }
    const cur = parseFloat(display)
    const result = calculate(prev, cur, op)
    const entry = `${prev} ${op} ${cur} = ${result}`
    setHistory((h) => [entry, ...h].slice(0, 8))
    setDisplay(String(result))
    if (result === 'Error') {
      os?.playSfx?.('error')
    }
    setPrev(null)
    setOp(null)
    setNewNum(true)
  }, [display, op, prev, os])

  const pressClear = useCallback(() => {
    setDisplay('0')
    setPrev(null)
    setOp(null)
    setNewNum(true)
  }, [])

  const pressCE = useCallback(() => {
    setDisplay('0')
    setNewNum(true)
  }, [])

  const pressBackspace = useCallback(() => {
    if (display === 'Error' || newNum || display.length === 1 || (display.length === 2 && display.startsWith('-'))) {
      setDisplay('0')
      setNewNum(true)
      return
    }
    setDisplay((d) => d.slice(0, -1) || '0')
  }, [display, newNum])

  const pressSign = useCallback(() => {
    if (display === 'Error' || display === '0') return
    const v = parseFloat(display)
    if (!Number.isFinite(v)) {
      setDisplay('Error')
      setNewNum(true)
      return
    }
    setDisplay(String(-v))
  }, [display])

  const pressReciprocal = useCallback(() => {
    if (display === 'Error') {
      os?.playSfx?.('error')
      return
    }
    const v = parseFloat(display)
    if (!Number.isFinite(v) || v === 0) {
      os?.playSfx?.('error')
      setDisplay('Error')
      setPrev(null)
      setOp(null)
      setNewNum(true)
      return
    }
    const result = parseFloat((1 / v).toFixed(10))
    if (!Number.isFinite(result)) {
      setDisplay('Error')
      setNewNum(true)
      return
    }
    setHistory((h) => [`1/(${v}) = ${result}`, ...h].slice(0, 8))
    setDisplay(String(result))
    setNewNum(true)
  }, [display, os])

  const pressSquare = useCallback(() => {
    if (display === 'Error') {
      os?.playSfx?.('error')
      return
    }
    const v = parseFloat(display)
    if (!Number.isFinite(v)) {
      setDisplay('Error')
      setNewNum(true)
      return
    }
    const result = parseFloat((v ** 2).toFixed(10))
    if (!Number.isFinite(result)) {
      os?.playSfx?.('error')
      setDisplay('Error')
      setNewNum(true)
      return
    }
    setHistory((h) => [`${v}² = ${result}`, ...h].slice(0, 8))
    setDisplay(String(result))
    setNewNum(true)
  }, [display, os])

  const pressSqrt = useCallback(() => {
    if (display === 'Error') {
      os?.playSfx?.('error')
      return
    }
    const v = parseFloat(display)
    if (!Number.isFinite(v) || v < 0) {
      os?.playSfx?.('error')
      setDisplay('Error')
      setPrev(null)
      setOp(null)
      setNewNum(true)
      return
    }
    const result = parseFloat(Math.sqrt(v).toFixed(10))
    setHistory((h) => [`√${v} = ${result}`, ...h].slice(0, 8))
    setDisplay(String(result))
    setNewNum(true)
  }, [display, os])

  const handleMemoryOp = useCallback(
    (kind) => {
      if (kind === 'MC') {
        setMemory(0)
        return
      }
      if (kind === 'MR') {
        setDisplay(String(memory))
        setNewNum(false)
        return
      }
      if (display === 'Error') {
        os?.playSfx?.('error')
        return
      }
      const parsed = parseFloat(display)
      if (!Number.isFinite(parsed)) {
        os?.playSfx?.('error')
        return
      }
      if (kind === 'M+') setMemory((m) => parseFloat((m + parsed).toFixed(10)))
      if (kind === 'M-') setMemory((m) => parseFloat((m - parsed).toFixed(10)))
      if (kind === 'MS') setMemory(parsed)
    },
    [display, memory, os]
  )

  const handleKeyInput = useCallback(
    (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const key = e.key

      if (key >= '0' && key <= '9') {
        e.preventDefault()
        pressNum(Number(key))
        return
      }
      if (key === '.') {
        e.preventDefault()
        pressDot()
        return
      }
      if (key === '+') {
        e.preventDefault()
        pressOp('+')
        return
      }
      if (key === '-') {
        e.preventDefault()
        pressOp('-')
        return
      }
      if (key === '*') {
        e.preventDefault()
        pressOp('×')
        return
      }
      if (key === '/') {
        e.preventDefault()
        pressOp('÷')
        return
      }
      if (key === '%') {
        e.preventDefault()
        pressOp('%')
        return
      }
      if (key === 'Enter' || key === '=') {
        e.preventDefault()
        pressEquals()
        return
      }
      if (key === 'Backspace') {
        e.preventDefault()
        pressBackspace()
        return
      }
      if (key === 'Escape') {
        e.preventDefault()
        pressClear()
      }
    },
    [pressNum, pressDot, pressOp, pressEquals, pressBackspace, pressClear]
  )

  useEffect(() => {
    const onWindowKeyDown = (e) => {
      const root = rootRef.current
      if (!root) return
      const focusInside = root.contains(document.activeElement)
      const isActiveCalcWindow = os?.activeApp === 'calculator'
      if (!focusInside && (!isActiveCalcWindow || isEditableElement(e.target))) {
        return
      }
      handleKeyInput(e)
    }
    window.addEventListener('keydown', onWindowKeyDown)
    return () => window.removeEventListener('keydown', onWindowKeyDown)
  }, [handleKeyInput, os?.activeApp])

  const BTN = ({ label, onClick, wide, variant = 'default', small }) => {
    const variantStyle =
      variant === 'blue'
        ? { background: '#b8d4f0', color: '#000000' }
        : variant === 'red'
          ? { background: '#f2c4c4', color: '#800000' }
          : variant === 'dark'
            ? { background: 'var(--os-surface-alt)', color: 'var(--os-text)' }
            : {}
    return (
      <button
        type="button"
        className={`pixel-btn flex items-center justify-center text-center ${wide ? 'col-span-2' : ''}`}
        style={{
          width: wide ? '100%' : 44,
          height: 34,
          fontFamily: "'Press Start 2P', monospace",
          fontSize: small ? 7 : 9,
          padding: 0,
          ...variantStyle,
        }}
        onClick={onClick}
      >
        {label}
      </button>
    )
  }

  const parsedDisplay = Number(display)
  const displayVal =
    display === 'Error' || !Number.isFinite(parsedDisplay)
      ? 'Error'
      : display.length > 10
        ? parsedDisplay.toExponential(4)
        : display

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      aria-label="Calculator"
      onMouseDown={() => rootRef.current?.focus({ preventScroll: true })}
      className="h-full flex gap-2 p-2 outline-none"
      style={{ background: 'var(--os-surface)', color: 'var(--os-text)' }}
    >
      {/* Main calculator */}
      <div className="flex flex-col gap-2 flex-shrink-0">
        {/* LCD Display */}
        <div
          className="pixel-border-in p-2 text-right"
          style={{ background: '#d4edda', minHeight: 50 }}
        >
          <div
            className="flex items-center justify-between"
            style={{ fontFamily: "'VT323', monospace", fontSize: 12, color: '#335533', minHeight: 14 }}
          >
            <span>{memory !== 0 ? `M:${memory}` : '\u00a0'}</span>
            <span>{prev !== null ? `${prev} ${op || ''}` : '\u00a0'}</span>
          </div>
          <div
            data-testid="calc-display"
            style={{
              fontFamily: "'VT323', monospace",
              fontSize: 28,
              color: displayVal === 'Error' ? '#990000' : '#000000',
              letterSpacing: 1,
            }}
          >
            {displayVal}
          </div>
        </div>

        {/* Memory row */}
        <div className="flex gap-1">
          {['MC', 'MR', 'M+', 'M-', 'MS'].map((lbl) => (
            <button
              key={lbl}
              type="button"
              className="pixel-btn"
              style={{ flex: 1, fontSize: 7, height: 24 }}
              onClick={() => handleMemoryOp(lbl)}
            >
              {lbl}
            </button>
          ))}
        </div>

        {/* Buttons grid */}
        <div className="grid grid-cols-4 gap-1">
          <BTN label="%" onClick={() => pressOp('%')} variant="dark" small />
          <BTN label="CE" onClick={pressCE} variant="dark" small />
          <BTN label="C" onClick={pressClear} variant="red" small />
          <BTN label="⌫" onClick={pressBackspace} variant="red" small />

          <BTN label="¹⁄ₓ" onClick={pressReciprocal} variant="dark" small />
          <BTN label="x²" onClick={pressSquare} variant="dark" small />
          <BTN label="√" onClick={pressSqrt} variant="dark" small />
          <BTN label="÷" onClick={() => pressOp('÷')} variant="blue" />

          {[7, 8, 9].map((n) => (
            <BTN key={n} label={n} onClick={() => pressNum(n)} />
          ))}
          <BTN label="×" onClick={() => pressOp('×')} variant="blue" />

          {[4, 5, 6].map((n) => (
            <BTN key={n} label={n} onClick={() => pressNum(n)} />
          ))}
          <BTN label="-" onClick={() => pressOp('-')} variant="blue" />

          {[1, 2, 3].map((n) => (
            <BTN key={n} label={n} onClick={() => pressNum(n)} />
          ))}
          <BTN label="+" onClick={() => pressOp('+')} variant="blue" />

          <BTN label="+/-" onClick={pressSign} small />
          <BTN label="0" onClick={() => pressNum(0)} />
          <BTN label="." onClick={pressDot} />
          <BTN label="=" onClick={pressEquals} variant="blue" />
        </div>
      </div>

      {/* History */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7 }}>HISTORY</span>
          {history.length > 0 && (
            <button
              type="button"
              className="pixel-btn"
              style={{ fontSize: 6, padding: '2px 4px' }}
              onClick={() => setHistory([])}
            >
              Clr
            </button>
          )}
        </div>
        <div
          className="pixel-border-in flex-1 overflow-auto p-1.5"
          style={{ background: 'var(--os-input-bg)', color: 'var(--os-text)' }}
        >
          {history.length === 0 ? (
            <div style={{ fontFamily: "'VT323', monospace", fontSize: 15, color: 'var(--os-text-muted)' }}>
              Keyboard: 0-9, +-*/, %, Enter, Esc
            </div>
          ) : (
            history.map((h, i) => (
              <div
                key={i}
                style={{
                  fontFamily: "'VT323', monospace",
                  fontSize: 15,
                  borderBottom: '1px solid var(--os-border-dark)',
                  padding: '2px 0',
                }}
              >
                {h}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
