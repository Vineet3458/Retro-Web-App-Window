import * as store from '../services/storeService.js'
import env from '../config/env.js'
import { emitSocket, logSystemEvent } from '../services/telemetryService.js'
import { SOCKET_EVENTS } from '../sockets/events.js'
import { asyncHandler } from '../middleware/errorHandler.js'

function sanitizeMessage(msg, { isAdmin = false } = {}) {
  if (!msg) return msg
  if (msg.channel === 'guestbook' && !isAdmin) {
    const copy = { ...msg }
    delete copy.senderEmail
    return copy
  }
  return msg
}

export const listMessages = asyncHandler(async (req, res) => {
  const { channel, limit } = req.query
  const isAdmin = String(req.headers['x-admin-pin'] || '') === String(env.adminPin)

  const [rawMessages, unreadCount, total] = await Promise.all([
    store.findMessages({
      channel: channel === 'contact' || channel === 'guestbook' ? channel : undefined,
      limit: limit ? Number(limit) : 50,
    }),
    store.countUnreadMessages(),
    store.countMessages(
      channel === 'contact' || channel === 'guestbook' ? { channel } : {}
    ),
  ])

  const messages = rawMessages.map((m) => sanitizeMessage(m, { isAdmin }))
  res.json({ ok: true, data: { messages, unreadCount, total } })
})

export const createMessage = asyncHandler(async (req, res) => {
  const channel = req.body.channel === 'guestbook' ? 'guestbook' : 'contact'
  const created = await store.createMessage({
    senderName: String(req.body.senderName).trim(),
    senderEmail: (req.body.senderEmail || '').trim(),
    subject: (req.body.subject || (channel === 'guestbook' ? 'Guestbook Entry' : 'Portfolio Inquiry')).trim(),
    body: String(req.body.body).trim(),
    channel,
    isRead: false,
    visitorTag: (req.body.visitorTag || 'Visitor').trim(),
  })

  const unreadCount = await store.countUnreadMessages()
  const publicMessage = sanitizeMessage(created, { isAdmin: false })

  emitSocket(SOCKET_EVENTS.MESSAGE_NEW, {
    message: publicMessage,
    unreadCount,
  })

  await logSystemEvent({
    type: 'MESSAGE_NEW',
    source: 'messageController',
    message: `New ${channel} message from ${created.senderName}`,
    metadata: { id: created._id, channel },
  })

  res.status(201).json({ ok: true, data: { message: publicMessage, unreadCount } })
})

export const markMessageRead = asyncHandler(async (req, res) => {
  const isRead = req.body?.isRead !== undefined ? Boolean(req.body.isRead) : true
  const updated = await store.markMessageRead(req.params.id, isRead)
  if (!updated) {
    return res.status(404).json({ ok: false, error: 'Message not found' })
  }

  const unreadCount = await store.countUnreadMessages()
  const isAdmin = String(req.headers['x-admin-pin'] || '') === String(env.adminPin)
  const sanitized = sanitizeMessage(updated, { isAdmin })

  emitSocket(SOCKET_EVENTS.MESSAGE_READ, {
    id: updated._id,
    isRead: updated.isRead,
    unreadCount,
  })

  return res.json({ ok: true, data: { message: sanitized, unreadCount } })
})

export const deleteMessage = asyncHandler(async (req, res) => {
  const removed = await store.deleteMessageById(req.params.id)
  if (!removed) {
    return res.status(404).json({ ok: false, error: 'Message not found' })
  }

  const unreadCount = await store.countUnreadMessages()
  emitSocket(SOCKET_EVENTS.MESSAGE_DELETED, {
    id: removed._id,
    unreadCount,
  })

  return res.json({ ok: true, data: { id: removed._id, unreadCount } })
})
