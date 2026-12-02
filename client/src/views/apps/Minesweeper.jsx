// apps/Minesweeper.jsx
import React, { useState, useCallback, useEffect, useContext } from 'react'
import { OsContext } from '../../controllers/OsContext'
import { scoresApi } from '../../services/scoresApi'
import { socketService, SOCKET_EVENTS } from '../../services/socketService'
import PixelIcon from '../components/PixelIcon'

const MODES = {
  beginner: { key: 'beginner', label: 'Beginner', desc: '9x9 • 10', rows: 9, cols: 9, mines: 10 },
  intermediate: { key: 'intermediate', label: 'Intermediate', desc: '12x12 • 22', rows: 12, cols: 12, mines: 22 },
}

const COUNT_COLORS = [
  '',
  '#0000ff',
  '#008000',
  '#ff0000',
  '#000080',
  '#800000',
  '#008080',
  '#000000',
  '#808080',
]

const PLAYER_NAME_KEY = 'pixelos_minesweeper_player'

function createEmptyBoard(rows, cols) {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      mine: false,
      revealed: false,
      flagged: false,
      exploded: false,
      wrongFlag: false,
      count: 0,
    }))
  )
}

function cloneBoard(board) {
  return board.map((row) => row.map((cell) => ({ ...cell })))
}

/**
 * Place mines after the first click, excluding (safeR, safeC) and all 8 neighbors.
 */
function populateMines(board, rows, cols, mines, safeR, safeC) {
  const next = cloneBoard(board)
  const candidates = []

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1) continue
      candidates.push([r, c])
    }
  }

  // Fisher-Yates shuffle
  for (let i = candidates.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = candidates[i]
    candidates[i] = candidates[j]
    candidates[j] = tmp
  }

  const countToPlace = Math.min(mines, candidates.length)
  for (let i = 0; i < countToPlace; i += 1) {
    const [mr, mc] = candidates[i]
    next[mr][mc].mine = true
  }

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (next[r][c].mine) continue
      let count = 0
      for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          if (dr === 0 && dc === 0) continue
          const nr = r + dr
          const nc = c + dc
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && next[nr][nc].mine) {
            count += 1
          }
        }
      }
      next[r][c].count = count
    }
  }

  return next
}

/**
 * Iterative BFS flood-reveal starting from one or more seed cells.
 */
function revealCellsBfs(board, seeds, rows, cols) {
  const next = cloneBoard(board)
  const queue = []
  let head = 0
  let hitMine = null

  for (let i = 0; i < seeds.length; i += 1) {
    const [sr, sc] = seeds[i]
    if (sr < 0 || sr >= rows || sc < 0 || sc >= cols) continue
    const cell = next[sr][sc]
    if (cell.revealed || cell.flagged) continue
    if (cell.mine) {
      hitMine = [sr, sc]
      break
    }
    cell.revealed = true
    if (cell.count === 0) {
      queue.push([sr, sc])
    }
  }

  if (hitMine) {
    return { board: next, hitMine }
  }

  while (head < queue.length) {
    const [cr, cc] = queue[head]
    head += 1
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue
        const nr = cr + dr
        const nc = cc + dc
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue
        const neighbor = next[nr][nc]
        if (neighbor.revealed || neighbor.flagged || neighbor.mine) continue
        neighbor.revealed = true
        if (neighbor.count === 0) {
          queue.push([nr, nc])
        }
      }
    }
  }

  return { board: next, hitMine: null }
}

function revealBoardOnLoss(board, explodedR, explodedC) {
  return board.map((row, r) =>
    row.map((cell, c) => {
      if (r === explodedR && c === explodedC) {
        return { ...cell, revealed: true, exploded: true }
      }
      if (cell.mine && !cell.flagged) {
        return { ...cell, revealed: true }
      }
      if (!cell.mine && cell.flagged) {
        return { ...cell, revealed: true, wrongFlag: true }
      }
      return cell
    })
  )
}

function checkWon(board) {
  for (let r = 0; r < board.length; r += 1) {
    for (let c = 0; c < board[r].length; c += 1) {
      const cell = board[r][c]
      if (!cell.mine && !cell.revealed) return false
    }
  }
  return true
}

function autoFlagAllMines(board) {
  return board.map((row) =>
    row.map((cell) => (cell.mine ? { ...cell, flagged: true } : cell))
  )
}

function SmileyFace({ mood }) {
  // 16x16 pixel-art Win98 smiley face
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" shapeRendering="crispEdges">
      <rect x="4" y="1" width="8" height="1" fill="#000000" />
      <rect x="2" y="2" width="2" height="1" fill="#000000" />
      <rect x="12" y="2" width="2" height="1" fill="#000000" />
      <rect x="1" y="3" width="1" height="2" fill="#000000" />
      <rect x="14" y="3" width="1" height="2" fill="#000000" />
      <rect x="0" y="5" width="1" height="6" fill="#000000" />
      <rect x="15" y="5" width="1" height="6" fill="#000000" />
      <rect x="1" y="11" width="1" height="2" fill="#000000" />
      <rect x="14" y="11" width="1" height="2" fill="#000000" />
      <rect x="2" y="13" width="2" height="1" fill="#000000" />
      <rect x="12" y="13" width="2" height="1" fill="#000000" />
      <rect x="4" y="14" width="8" height="1" fill="#000000" />
      <rect x="4" y="2" width="8" height="12" fill="#ffee00" />
      <rect x="2" y="3" width="12" height="10" fill="#ffee00" />
      <rect x="1" y="5" width="14" height="6" fill="#ffee00" />

      {mood === 'won' && (
        <>
          <rect x="2" y="5" width="12" height="1" fill="#000000" />
          <rect x="3" y="6" width="4" height="2" fill="#000000" />
          <rect x="9" y="6" width="4" height="2" fill="#000000" />
          <rect x="4" y="6" width="1" height="1" fill="#ffffff" />
          <rect x="10" y="6" width="1" height="1" fill="#ffffff" />
          <rect x="5" y="10" width="6" height="1" fill="#000000" />
          <rect x="4" y="9" width="1" height="1" fill="#000000" />
          <rect x="11" y="9" width="1" height="1" fill="#000000" />
        </>
      )}

      {mood === 'lost' && (
        <>
          <rect x="4" y="5" width="1" height="1" fill="#000000" />
          <rect x="6" y="5" width="1" height="1" fill="#000000" />
          <rect x="5" y="6" width="1" height="1" fill="#000000" />
          <rect x="4" y="7" width="1" height="1" fill="#000000" />
          <rect x="6" y="7" width="1" height="1" fill="#000000" />
          <rect x="9" y="5" width="1" height="1" fill="#000000" />
          <rect x="11" y="5" width="1" height="1" fill="#000000" />
          <rect x="10" y="6" width="1" height="1" fill="#000000" />
          <rect x="9" y="7" width="1" height="1" fill="#000000" />
          <rect x="11" y="7" width="1" height="1" fill="#000000" />
          <rect x="5" y="10" width="6" height="1" fill="#000000" />
          <rect x="4" y="11" width="1" height="1" fill="#000000" />
          <rect x="11" y="11" width="1" height="1" fill="#000000" />
        </>
      )}

      {mood === 'nervous' && (
        <>
          <rect x="4" y="5" width="2" height="2" fill="#000000" />
          <rect x="10" y="5" width="2" height="2" fill="#000000" />
          <rect x="7" y="9" width="2" height="3" fill="#000000" />
          <rect x="6" y="10" width="4" height="1" fill="#000000" />
        </>
      )}

      {mood === 'playing' && (
        <>
          <rect x="4" y="5" width="2" height="2" fill="#000000" />
          <rect x="10" y="5" width="2" height="2" fill="#000000" />
          <rect x="5" y="10" width="6" height="1" fill="#000000" />
          <rect x="4" y="9" width="1" height="1" fill="#000000" />
          <rect x="11" y="9" width="1" height="1" fill="#000000" />
        </>
      )}
    </svg>
  )
}

function FlagGlyph() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" shapeRendering="crispEdges">
      <rect x="6" y="2" width="2" height="9" fill="#000000" />
      <rect x="3" y="11" width="8" height="2" fill="#000000" />
      <rect x="2" y="2" width="4" height="5" fill="#d82800" />
      <rect x="4" y="3" width="2" height="3" fill="#ff0000" />
    </svg>
  )
}

function MineGlyph({ wrong = false }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" shapeRendering="crispEdges">
      <rect x="6" y="1" width="2" height="12" fill="#000000" />
      <rect x="1" y="6" width="12" height="2" fill="#000000" />
      <rect x="3" y="3" width="8" height="8" fill="#000000" />
      <rect x="2" y="5" width="10" height="4" fill="#000000" />
      <rect x="5" y="2" width="4" height="10" fill="#000000" />
      <rect x="4" y="4" width="2" height="2" fill="#ffffff" />
      {wrong && (
        <>
          <rect x="2" y="2" width="2" height="2" fill="#ff0000" />
          <rect x="10" y="2" width="2" height="2" fill="#ff0000" />
          <rect x="4" y="4" width="2" height="2" fill="#ff0000" />
          <rect x="8" y="4" width="2" height="2" fill="#ff0000" />
          <rect x="6" y="6" width="2" height="2" fill="#ff0000" />
          <rect x="4" y="8" width="2" height="2" fill="#ff0000" />
          <rect x="8" y="8" width="2" height="2" fill="#ff0000" />
          <rect x="2" y="10" width="2" height="2" fill="#ff0000" />
          <rect x="10" y="10" width="2" height="2" fill="#ff0000" />
        </>
      )}
    </svg>
  )
}

function SegDisplay({ value, digits = 3 }) {
  const num = Number(value) || 0
  const formatted =
    num < 0
      ? `-${String(Math.min(99, Math.abs(num))).padStart(digits - 1, '0')}`
      : String(Math.min(999, num)).padStart(digits, '0')
  return (
    <div
      className="pixel-border-in px-1.5 py-0.5"
      style={{
        background: '#000000',
        color: '#ff2d2d',
        fontFamily: "'VT323', monospace",
        fontSize: 22,
        lineHeight: 1,
        minWidth: digits * 14 + 8,
        textAlign: 'right',
        letterSpacing: 2,
      }}
    >
      {formatted}
    </div>
  )
}

export default function Minesweeper() {
  const os = useContext(OsContext)

  const [difficulty, setDifficulty] = useState('beginner')
  const mode = MODES[difficulty]

  const [board, setBoard] = useState(() => createEmptyBoard(mode.rows, mode.cols))
  const [minesPlaced, setMinesPlaced] = useState(false)
  const [status, setStatus] = useState('playing') // 'playing' | 'won' | 'lost'
  const [flagCount, setFlagCount] = useState(mode.mines)
  const [time, setTime] = useState(0)
  const [pressingCell, setPressingCell] = useState(false)

  // Leaderboard & Win submission state
  const [leaderboardOpen, setLeaderboardOpen] = useState(false)
  const [leaderboardDiff, setLeaderboardDiff] = useState('beginner')
  const [scores, setScores] = useState([])
  const [scoresLoading, setScoresLoading] = useState(false)
  const [playerName, setPlayerName] = useState(() => {
    try {
      return window.localStorage.getItem(PLAYER_NAME_KEY) || 'Player 1'
    } catch {
      return 'Player 1'
    }
  })
  const [submittingScore, setSubmittingScore] = useState(false)
  const [submittedResult, setSubmittedResult] = useState(null)
  const [submitError, setSubmitError] = useState('')

  // Timer starts once mines have been placed on first click
  useEffect(() => {
    if (!minesPlaced || status !== 'playing') return undefined
    const timer = window.setInterval(() => {
      setTime((s) => Math.min(s + 1, 999))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [minesPlaced, status])

  const fetchLeaderboard = useCallback(async (targetDiff) => {
    const diff = targetDiff || leaderboardDiff
    setScoresLoading(true)
    try {
      const res = await scoresApi.getScores({
        difficulty: diff,
        limit: 10,
        game: 'minesweeper',
      })
      const list = Array.isArray(res) ? res : res?.scores || []
      setScores(list)
    } catch {
      // keep existing scores if backend unreachable
    } finally {
      setScoresLoading(false)
    }
  }, [leaderboardDiff])

  // Fetch leaderboard when modal opens or tab changes
  useEffect(() => {
    if (leaderboardOpen) {
      fetchLeaderboard(leaderboardDiff)
    }
  }, [leaderboardOpen, leaderboardDiff, fetchLeaderboard])

  // Real-time Socket.IO leaderboard sync
  useEffect(() => {
    const unsub = socketService.on(SOCKET_EVENTS.SCORE_NEW, (payload) => {
      const incoming = payload?.score
      if (!incoming) return
      if (!leaderboardOpen) return
      if (incoming.difficulty === leaderboardDiff) {
        fetchLeaderboard(leaderboardDiff)
      }
    })
    return unsub
  }, [leaderboardOpen, leaderboardDiff, fetchLeaderboard])

  const resetGame = useCallback(
    (nextDiff = difficulty) => {
      const target = MODES[nextDiff] || MODES.beginner
      setDifficulty(target.key)
      setBoard(createEmptyBoard(target.rows, target.cols))
      setMinesPlaced(false)
      setStatus('playing')
      setFlagCount(target.mines)
      setTime(0)
      setPressingCell(false)
      setSubmittedResult(null)
      setSubmitError('')
    },
    [difficulty]
  )

  const finalizeWin = useCallback(
    (wonBoard) => {
      const flagged = autoFlagAllMines(wonBoard)
      setBoard(flagged)
      setFlagCount(0)
      setStatus('won')
      os?.playSfx?.('win')
    },
    [os]
  )

  const finalizeLoss = useCallback(
    (lostBoard, explodedR, explodedC) => {
      setBoard(revealBoardOnLoss(lostBoard, explodedR, explodedC))
      setStatus('lost')
      os?.playSfx?.('error')
    },
    [os]
  )

  const handleCellClick = useCallback(
    (r, c) => {
      if (status !== 'playing') return
      const clicked = board[r][c]
      if (clicked.flagged) return

      // Chord-click on already revealed numbered cell
      if (clicked.revealed) {
        if (clicked.count <= 0) return
        let adjacentFlags = 0
        const unflaggedNeighbors = []
        for (let dr = -1; dr <= 1; dr += 1) {
          for (let dc = -1; dc <= 1; dc += 1) {
            if (dr === 0 && dc === 0) continue
            const nr = r + dr
            const nc = c + dc
            if (nr < 0 || nr >= mode.rows || nc < 0 || nc >= mode.cols) continue
            const nb = board[nr][nc]
            if (nb.flagged) adjacentFlags += 1
            else if (!nb.revealed) unflaggedNeighbors.push([nr, nc])
          }
        }
        if (adjacentFlags !== clicked.count || unflaggedNeighbors.length === 0) return

        const { board: nextBoard, hitMine } = revealCellsBfs(
          board,
          unflaggedNeighbors,
          mode.rows,
          mode.cols
        )
        if (hitMine) {
          finalizeLoss(nextBoard, hitMine[0], hitMine[1])
          return
        }
        if (checkWon(nextBoard)) {
          finalizeWin(nextBoard)
        } else {
          setBoard(nextBoard)
          os?.playSfx?.('click')
        }
        return
      }

      // First click: generate mines safely around (r, c)
      let workingBoard = board
      if (!minesPlaced) {
        workingBoard = populateMines(board, mode.rows, mode.cols, mode.mines, r, c)
        setMinesPlaced(true)
        setTime((t) => (t === 0 ? 1 : t))
      }

      if (workingBoard[r][c].mine) {
        finalizeLoss(workingBoard, r, c)
        return
      }

      const { board: nextBoard } = revealCellsBfs(
        workingBoard,
        [[r, c]],
        mode.rows,
        mode.cols
      )

      if (checkWon(nextBoard)) {
        finalizeWin(nextBoard)
      } else {
        setBoard(nextBoard)
        os?.playSfx?.('click')
      }
    },
    [board, status, minesPlaced, mode, finalizeLoss, finalizeWin, os]
  )

  const handleRightClick = useCallback(
    (e, r, c) => {
      e.preventDefault()
      e.stopPropagation()
      if (status !== 'playing') return
      const target = board[r][c]
      if (target.revealed) return

      const nextFlagged = !target.flagged
      setBoard((prev) =>
        prev.map((row, ri) =>
          row.map((cell, ci) =>
            ri === r && ci === c ? { ...cell, flagged: nextFlagged } : cell
          )
        )
      )
      setFlagCount((f) => f + (nextFlagged ? -1 : 1))
    },
    [board, status]
  )

  const handleSubmitScore = useCallback(
    async (e) => {
      e.preventDefault()
      const cleanName = playerName.trim().slice(0, 32) || 'Player 1'
      try {
        window.localStorage.setItem(PLAYER_NAME_KEY, cleanName)
      } catch {
        // ignore storage errors
      }
      setSubmittingScore(true)
      setSubmitError('')
      try {
        const res = await scoresApi.submitScore({
          game: 'minesweeper',
          playerName: cleanName,
          difficulty: mode.key,
          timeSeconds: Math.max(1, time),
          rows: mode.rows,
          cols: mode.cols,
          mines: mode.mines,
        })
        setSubmittedResult(res)
        setLeaderboardDiff(mode.key)
        fetchLeaderboard(mode.key)
        os?.playSfx?.('notify')
      } catch (err) {
        setSubmitError(err?.message || 'Could not submit score')
        os?.playSfx?.('error')
      } finally {
        setSubmittingScore(false)
      }
    },
    [playerName, mode, time, fetchLeaderboard, os]
  )

  const mood =
    status === 'won'
      ? 'won'
      : status === 'lost'
      ? 'lost'
      : pressingCell
      ? 'nervous'
      : 'playing'

  const cellPx = difficulty === 'intermediate' ? 22 : 26

  return (
    <div
      className="flex flex-col items-center p-2 bg-[#c0c0c0] h-full overflow-hidden relative"
      style={{ userSelect: 'none' }}
      onMouseUp={() => setPressingCell(false)}
      onContextMenu={(e) => {
        e.preventDefault()
        e.stopPropagation()
      }}
    >
      {/* Mode & Leaderboard Toolbar */}
      <div className="w-full flex flex-wrap items-center justify-between gap-1 mb-2">
        <div className="flex items-center gap-1">
          {Object.values(MODES).map((m) => (
            <button
              key={m.key}
              type="button"
              className={`pixel-btn ${difficulty === m.key ? 'pressed' : ''}`}
              style={{ padding: '3px 6px', fontSize: 7 }}
              onClick={() => resetGame(m.key)}
              title={`${m.label} (${m.desc})`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`pixel-btn ${leaderboardOpen ? 'pressed' : ''}`}
          style={{ padding: '3px 6px', fontSize: 7 }}
          onClick={() => {
            setLeaderboardDiff(difficulty)
            setLeaderboardOpen((o) => !o)
          }}
          title="Top 10 Leaderboard"
        >
          <PixelIcon name="trophy" size={12} />
          Top 10
        </button>
      </div>

      {/* Win98 Scoreboard Header */}
      <div className="pixel-border-in w-full flex items-center justify-between px-2 py-1.5 mb-2 bg-[#c0c0c0]">
        <SegDisplay value={flagCount} />
        <button
          type="button"
          className="pixel-btn"
          style={{ width: 32, height: 30, padding: 0 }}
          onClick={() => resetGame(difficulty)}
          title="New Game"
        >
          <SmileyFace mood={mood} />
        </button>
        <SegDisplay value={time} />
      </div>

      {/* Minefield Grid */}
      <div className="flex-1 w-full flex items-start justify-center overflow-auto">
        <div className="pixel-border-in inline-block bg-[#c0c0c0] p-0.5">
          {board.map((row, r) => (
            <div key={r} className="flex">
              {row.map((cell, c) => {
                let inner = null
                if (cell.revealed) {
                  if (cell.wrongFlag) {
                    inner = <MineGlyph wrong />
                  } else if (cell.mine) {
                    inner = <MineGlyph />
                  } else if (cell.count > 0) {
                    inner = (
                      <span
                        style={{
                          color: COUNT_COLORS[cell.count],
                          fontFamily: "'Press Start 2P', monospace",
                          fontSize: difficulty === 'intermediate' ? 9 : 11,
                          lineHeight: 1,
                        }}
                      >
                        {cell.count}
                      </span>
                    )
                  }
                } else if (cell.flagged) {
                  inner = <FlagGlyph />
                }

                return (
                  <div
                    key={c}
                    className={`flex items-center justify-center ${
                      cell.revealed ? '' : 'cursor-pointer'
                    }`}
                    style={{
                      width: cellPx,
                      height: cellPx,
                      background: cell.exploded ? '#ff2d2d' : '#c0c0c0',
                      ...(cell.revealed
                        ? {
                            borderTop: '1px solid #808080',
                            borderLeft: '1px solid #808080',
                            borderBottom: '1px solid #dfdfdf',
                            borderRight: '1px solid #dfdfdf',
                          }
                        : {
                            borderTop: '2px solid #ffffff',
                            borderLeft: '2px solid #ffffff',
                            borderBottom: '2px solid #808080',
                            borderRight: '2px solid #808080',
                          }),
                    }}
                    onMouseDown={(e) => {
                      if (e.button === 0 && status === 'playing' && !cell.revealed && !cell.flagged) {
                        setPressingCell(true)
                      }
                    }}
                    onClick={() => handleCellClick(r, c)}
                    onContextMenu={(e) => handleRightClick(e, r, c)}
                  >
                    {inner}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Win / Loss Footer */}
      {status !== 'playing' && (
        <div className="w-full pixel-border-out bg-[#c0c0c0] p-2 mt-2 flex flex-col gap-1.5">
          {status === 'won' ? (
            <>
              <div
                className="flex items-center justify-between"
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#008000' }}
              >
                <span>CLEARED IN {Math.max(1, time)}s!</span>
                <button
                  type="button"
                  className="pixel-btn"
                  style={{ padding: '2px 6px', fontSize: 7 }}
                  onClick={() => resetGame(difficulty)}
                >
                  Play Again
                </button>
              </div>

              {!submittedResult ? (
                <form onSubmit={handleSubmitScore} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    className="pixel-input flex-1"
                    style={{ padding: '3px 5px', fontSize: 8 }}
                    maxLength={32}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Your name..."
                  />
                  <button
                    type="submit"
                    className="pixel-btn"
                    style={{ padding: '4px 7px', fontSize: 7 }}
                    disabled={submittingScore}
                  >
                    {submittingScore ? 'Saving...' : 'Submit'}
                  </button>
                </form>
              ) : (
                <div
                  className="flex items-center justify-between"
                  style={{ fontFamily: "'VT323', monospace", fontSize: 15, color: '#000080' }}
                >
                  <span>
                    Score saved! Rank #{submittedResult.rank}
                    {submittedResult.isTopTen ? ' (Top 10!)' : ''}
                  </span>
                  <button
                    type="button"
                    className="pixel-btn"
                    style={{ padding: '2px 6px', fontSize: 7 }}
                    onClick={() => {
                      setLeaderboardDiff(difficulty)
                      setLeaderboardOpen(true)
                    }}
                  >
                    View Board
                  </button>
                </div>
              )}
              {submitError && (
                <div style={{ fontFamily: "'VT323', monospace", fontSize: 14, color: '#aa0000' }}>
                  {submitError}
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center justify-between">
              <span
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#aa0000' }}
              >
                BOOM! GAME OVER
              </span>
              <button
                type="button"
                className="pixel-btn"
                style={{ padding: '3px 8px', fontSize: 7 }}
                onClick={() => resetGame(difficulty)}
              >
                Try Again
              </button>
            </div>
          )}
        </div>
      )}

      {/* MongoDB + Socket.IO Top-10 Leaderboard Modal */}
      {leaderboardOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center bg-black/50 z-50 p-3"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setLeaderboardOpen(false)
          }}
        >
          <div className="window-chrome w-full max-w-sm flex flex-col">
            <div className="title-bar cursor-default">
              <PixelIcon name="trophy" size={14} />
              <span className="flex-1">Minesweeper Top 10</span>
              <button
                type="button"
                className="title-bar-btn"
                onClick={() => setLeaderboardOpen(false)}
              >
                <PixelIcon name="close" size={10} />
              </button>
            </div>

            <div className="p-2.5 flex flex-col gap-2 bg-[#c0c0c0]">
              <div className="flex items-center justify-between gap-1">
                <div className="flex gap-1">
                  {Object.values(MODES).map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      className={`pixel-btn ${leaderboardDiff === m.key ? 'pressed' : ''}`}
                      style={{ padding: '3px 6px', fontSize: 7 }}
                      onClick={() => setLeaderboardDiff(m.key)}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="pixel-btn"
                  style={{ padding: '3px 6px', fontSize: 7 }}
                  onClick={() => fetchLeaderboard(leaderboardDiff)}
                >
                  <PixelIcon name="refresh" size={11} />
                </button>
              </div>

              <div className="pixel-border-in bg-white max-h-60 overflow-y-auto">
                <div
                  className="flex items-center px-2 py-1 bg-[#dfdfdf] border-b border-[#808080]"
                  style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 6, color: '#000' }}
                >
                  <span className="w-8">#</span>
                  <span className="flex-1">PLAYER</span>
                  <span className="w-14 text-right">TIME</span>
                </div>

                {scoresLoading && scores.length === 0 ? (
                  <div className="p-3 text-center" style={{ fontFamily: "'VT323'", fontSize: 16 }}>
                    Loading scores...
                  </div>
                ) : scores.length === 0 ? (
                  <div className="p-3 text-center" style={{ fontFamily: "'VT323'", fontSize: 16 }}>
                    No scores recorded yet.
                  </div>
                ) : (
                  scores.slice(0, 10).map((entry, idx) => (
                    <div
                      key={entry._id || `${entry.playerName}-${idx}`}
                      className="flex items-center px-2 py-1 border-b border-[#eeeeee]"
                      style={{
                        fontFamily: "'VT323', monospace",
                        fontSize: 16,
                        background: idx === 0 ? '#ffffd8' : idx % 2 === 0 ? '#ffffff' : '#f7f7f7',
                        color: '#000000',
                      }}
                    >
                      <span
                        className="w-8"
                        style={{
                          fontFamily: "'Press Start 2P', monospace",
                          fontSize: 7,
                          color: idx === 0 ? '#aa5500' : '#404040',
                        }}
                      >
                        {idx + 1}
                      </span>
                      <span className="flex-1 truncate">{entry.playerName}</span>
                      <span
                        className="w-14 text-right"
                        style={{ fontWeight: 'bold', color: '#000080' }}
                      >
                        {entry.timeSeconds}s
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="flex items-center justify-between">
                <span style={{ fontFamily: "'VT323', monospace", fontSize: 13, color: '#404040' }}>
                  Live via MongoDB + Socket.IO
                </span>
                <button
                  type="button"
                  className="pixel-btn"
                  onClick={() => setLeaderboardOpen(false)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
