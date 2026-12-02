import * as vfsService from '../services/vfsService.js'
import { emitSocket, logSystemEvent } from '../services/telemetryService.js'
import { SOCKET_EVENTS } from '../sockets/events.js'
import { asyncHandler } from '../middleware/errorHandler.js'

export const getTree = asyncHandler(async (_req, res) => {
  const data = await vfsService.getTree()
  res.json({ ok: true, data })
})

export const listNodes = asyncHandler(async (req, res) => {
  const { parentId, path, trashed } = req.query
  const nodes = await vfsService.listNodes({ parentId, path, trashed })
  res.json({ ok: true, data: { nodes } })
})

export const getNodeById = asyncHandler(async (req, res) => {
  const node = await vfsService.getNodeById(req.params.id)
  res.json({ ok: true, data: { node } })
})

export const resolvePath = asyncHandler(async (req, res) => {
  const targetPath = req.query.path || '/'
  const result = await vfsService.resolvePath(targetPath)
  res.json({ ok: true, data: result })
})

export const createNode = asyncHandler(async (req, res) => {
  const node = await vfsService.createNode(req.body)

  emitSocket(SOCKET_EVENTS.VFS_CREATED, { node })
  emitSocket(SOCKET_EVENTS.VFS_TREE_SYNC, { reason: 'created', path: node.path })

  await logSystemEvent({
    type: 'VFS_CREATE',
    source: 'vfsController',
    message: `Created ${node.type} ${node.path}`,
    metadata: { id: node._id, path: node.path, type: node.type },
  })

  res.status(201).json({ ok: true, data: { node } })
})

export const updateNode = asyncHandler(async (req, res) => {
  const prev = await vfsService.getNodeById(req.params.id)
  const node = await vfsService.updateNode(req.params.id, req.body)

  emitSocket(SOCKET_EVENTS.VFS_UPDATED, { node })
  if (prev.path !== node.path || String(prev.parentId) !== String(node.parentId)) {
    emitSocket(SOCKET_EVENTS.VFS_TREE_SYNC, { reason: 'updated', path: node.path })
  }

  await logSystemEvent({
    type: 'VFS_UPDATE',
    source: 'vfsController',
    message: `Updated ${node.path}`,
    metadata: { id: node._id, path: node.path, sizeBytes: node.sizeBytes },
  })

  res.json({ ok: true, data: { node } })
})

export const deleteNode = asyncHandler(async (req, res) => {
  const permanent = req.query.permanent === 'true' || req.query.permanent === '1'
  const result = await vfsService.deleteNode(req.params.id, { permanent })

  emitSocket(SOCKET_EVENTS.VFS_DELETED, {
    id: result.id,
    permanent: result.permanent,
    path: result.path,
  })
  emitSocket(SOCKET_EVENTS.VFS_TREE_SYNC, {
    reason: result.permanent ? 'deleted-permanent' : 'trashed',
    path: result.path,
  })

  await logSystemEvent({
    type: 'VFS_DELETE',
    source: 'vfsController',
    message: `${result.permanent ? 'Permanently deleted' : 'Moved to Recycle Bin'} ${result.path}`,
    metadata: result,
  })

  res.json({ ok: true, data: result })
})

export const restoreNode = asyncHandler(async (req, res) => {
  const node = await vfsService.restoreNode(req.params.id)

  emitSocket(SOCKET_EVENTS.VFS_RESTORED, { node })
  emitSocket(SOCKET_EVENTS.VFS_TREE_SYNC, { reason: 'restored', path: node.path })

  await logSystemEvent({
    type: 'VFS_RESTORE',
    source: 'vfsController',
    message: `Restored ${node.path} from Recycle Bin`,
    metadata: { id: node._id, path: node.path },
  })

  res.json({ ok: true, data: { node } })
})

export const emptyRecycleBin = asyncHandler(async (_req, res) => {
  const result = await vfsService.emptyRecycleBin()

  emitSocket(SOCKET_EVENTS.VFS_TREE_SYNC, { reason: 'recycle-bin-emptied' })

  await logSystemEvent({
    type: 'VFS_DELETE',
    source: 'vfsController',
    message: `Emptied Recycle Bin (${result.deletedCount} item(s) removed)`,
    metadata: result,
  })

  res.json({ ok: true, data: result })
})
