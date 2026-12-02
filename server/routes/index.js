import { Router } from 'express'
import { getHealth } from '../controllers/systemController.js'
import vfsRoutes from './vfsRoutes.js'
import portfolioRoutes from './portfolioRoutes.js'
import messageRoutes from './messageRoutes.js'
import settingsRoutes from './settingsRoutes.js'
import scoreRoutes from './scoreRoutes.js'
import systemRoutes from './systemRoutes.js'

const router = Router()

router.get('/health', getHealth)
router.use('/vfs', vfsRoutes)
router.use('/portfolio', portfolioRoutes)
router.use('/messages', messageRoutes)
router.use('/settings', settingsRoutes)
router.use('/scores', scoreRoutes)
router.use('/system', systemRoutes)

export default router
