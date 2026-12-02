import { Router } from 'express'
import * as scoreController from '../controllers/scoreController.js'
import { requireFields, validateBody } from '../middleware/validateRequest.js'

const router = Router()

router.get('/', scoreController.listScores)
router.post(
  '/',
  requireFields(['playerName', 'timeSeconds']),
  validateBody((body) => {
    const t = Number(body.timeSeconds)
    if (!Number.isFinite(t) || t < 1 || t > 9999) {
      return 'timeSeconds must be a number between 1 and 9999'
    }
    return null
  }),
  scoreController.createScore
)

export default router
