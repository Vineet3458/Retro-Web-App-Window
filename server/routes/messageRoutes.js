import { Router } from 'express'
import * as messageController from '../controllers/messageController.js'
import { messageRateLimiter } from '../middleware/rateLimiter.js'
import { requireFields, validateObjectIdParam } from '../middleware/validateRequest.js'

const router = Router()

router.get('/', messageController.listMessages)
router.post('/', messageRateLimiter, requireFields(['senderName', 'body']), messageController.createMessage)
router.patch('/:id/read', validateObjectIdParam('id'), messageController.markMessageRead)
router.delete('/:id', validateObjectIdParam('id'), messageController.deleteMessage)

export default router
