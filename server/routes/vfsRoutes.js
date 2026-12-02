import { Router } from 'express'
import * as vfsController from '../controllers/vfsController.js'
import { requireFields, validateObjectIdParam } from '../middleware/validateRequest.js'

const router = Router()

router.get('/tree', vfsController.getTree)
router.get('/nodes', vfsController.listNodes)
router.get('/nodes/:id', validateObjectIdParam('id'), vfsController.getNodeById)
router.get('/resolve', vfsController.resolvePath)
router.post('/nodes', requireFields(['name']), vfsController.createNode)
router.put('/nodes/:id', validateObjectIdParam('id'), vfsController.updateNode)
router.delete('/nodes/:id', validateObjectIdParam('id'), vfsController.deleteNode)
router.post('/nodes/:id/restore', validateObjectIdParam('id'), vfsController.restoreNode)
router.delete('/recycle-bin', vfsController.emptyRecycleBin)

export default router
