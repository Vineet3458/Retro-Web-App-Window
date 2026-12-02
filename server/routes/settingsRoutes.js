import { Router } from 'express'
import * as settingsController from '../controllers/settingsController.js'

const router = Router()

router.get('/', settingsController.getSettings)
router.patch('/', settingsController.updateSettings)
router.post('/reset', settingsController.resetSettings)

export default router
