import * as store from '../services/storeService.js'
import { emitSocket, logSystemEvent } from '../services/telemetryService.js'
import { SOCKET_EVENTS } from '../sockets/events.js'
import { asyncHandler } from '../middleware/errorHandler.js'

const DIFFICULTY_DEFAULTS = {
  beginner: { rows: 9, cols: 9, mines: 10 },
  intermediate: { rows: 16, cols: 16, mines: 40 },
  expert: { rows: 16, cols: 30, mines: 99 },
}

export const listScores = asyncHandler(async (req, res) => {
  const { difficulty, limit } = req.query
  const validDiff = ['beginner', 'intermediate', 'expert'].includes(difficulty)
    ? difficulty
    : undefined

  const scores = await store.findHighScores({
    game: 'minesweeper',
    difficulty: validDiff,
    limit: limit ? Number(limit) : 10,
  })

  res.json({
    ok: true,
    data: {
      scores,
      difficulty: validDiff || 'all',
    },
  })
})

export const createScore = asyncHandler(async (req, res) => {
  const difficulty = ['beginner', 'intermediate', 'expert'].includes(req.body.difficulty)
    ? req.body.difficulty
    : 'beginner'
  const defaults = DIFFICULTY_DEFAULTS[difficulty]

  const score = await store.createHighScore({
    game: 'minesweeper',
    playerName: String(req.body.playerName).trim().slice(0, 32),
    difficulty,
    timeSeconds: Math.max(1, Math.round(Number(req.body.timeSeconds))),
    rows: Number(req.body.rows) || defaults.rows,
    cols: Number(req.body.cols) || defaults.cols,
    mines: Number(req.body.mines) || defaults.mines,
  })

  const board = await store.findHighScores({
    game: 'minesweeper',
    difficulty,
    limit: 100,
  })
  const rankIdx = board.findIndex((s) => String(s._id) === String(score._id))
  const rank = rankIdx >= 0 ? rankIdx + 1 : board.length
  const isTopTen = rank <= 10

  emitSocket(SOCKET_EVENTS.SCORE_NEW, { score, rank, isTopTen })

  await logSystemEvent({
    type: 'SCORE_NEW',
    source: 'scoreController',
    message: `${score.playerName} cleared ${difficulty} Minesweeper in ${score.timeSeconds}s (#${rank})`,
    metadata: { id: score._id, difficulty, timeSeconds: score.timeSeconds, rank },
  })

  res.status(201).json({
    ok: true,
    data: { score, rank, isTopTen },
  })
})
