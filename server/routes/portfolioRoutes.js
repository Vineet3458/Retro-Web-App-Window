import { Router } from 'express'
import * as portfolioController from '../controllers/portfolioController.js'
import { requireAdminPin } from '../middleware/validateRequest.js'

const router = Router()

router.get('/', portfolioController.getPortfolio)
router.put('/', requireAdminPin, portfolioController.updatePortfolio)

export default router
