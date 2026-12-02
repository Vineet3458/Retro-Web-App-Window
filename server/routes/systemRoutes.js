import { Router } from 'express'
import * as systemController from '../controllers/systemController.js'
import { requireFields } from '../middleware/validateRequest.js'

const router = Router()

router.get('/health', systemController.getHealth)
router.get('/telemetry', systemController.getTelemetry)
router.get('/logs', systemController.getLogs)
router.post('/terminal/exec', requireFields(['command']), systemController.execTerminalCommand)

export default router
