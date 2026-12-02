import path from 'path'
import mongoose from 'mongoose'
import * as store from './storeService.js'

const MAX_CONTENT_BYTES = 2 * 1024 * 1024

const MIME_BY_EXT = {
  '.txt': 'text/plain',
  '.md': 'text/markdown',
  '.json': 'application/json',
  '.js': 'application/javascript',
  '.jsx': 'application/javascript',
  '.ts': 'text/typescript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.sys': 'text/plain',
  '.bat': 'text/plain',
  '.log': 'text/plain',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.zip': 'application/zip',
}

const ICON_BY_EXT = {
  '.png': 'file_image',
  '.jpg': 'file_image',
  '.jpeg': 'file_image',
  '.gif': 'file_image',
  '.webp': 'file_image',
  '.svg': 'file_image',
  '.json': 'file_json',
  '.js': 'file_code',
  '.jsx': 'file_code',
  '.ts': 'file_code',
  '.css': 'file_code',
  '.html': 'file_code',
  '.bat': 'file_code',
  '.sys': 'file_code',
}

function makeError(message, statusCode = 400) {
  const err = new Error(message)
  err.statusCode = statusCode
  return err
}

/**
 * Normalize a VFS path into canonical Unix-like format:
 *   "/" | "/C:" | "/C:/Documents/Notes.txt"
 */
export function normalizeVfsPath(rawPath, cwd = '/') {
  let input = String(rawPath ?? '/').trim()
  if (!input) return '/'

  input = input.replace(/\\/g, '/')

  // Friendly aliases for Win98 & terminal users
  if (input === '~' || input.startsWith('~/')) {
    input = '/C:/Documents' + input.slice(1)
  }
  if (/^[A-Za-z]:($|\/)/.test(input)) {
    input = '/' + input
  }

  // Normalize drive aliases like "/C: Drive/..." -> "/C:/..."
  input = input
    .replace(/^\/C:\s*Drive(?=\/|$)/i, '/C:')
    .replace(/^\/D:\s*Downloads(?=\/|$)/i, '/D:')

  const isAbsolute = input.startsWith('/')
  const base = isAbsolute ? '' : normalizeVfsPath(cwd, '/')
  const combined = isAbsolute ? input : `${base === '/' ? '' : base}/${input}`

  const segments = []
  for (const seg of combined.split('/')) {
    if (!seg || seg === '.') continue
    if (seg === '..') {
      segments.pop()
    } else {
      segments.push(seg)
    }
  }

  if (segments.length === 0) return '/'
  if (/^[A-Za-z]:$/.test(segments[0])) {
    segments[0] = segments[0].toUpperCase()
  }
  return '/' + segments.join('/')
}

export function inferFileMetadata(name, type, explicitIcon, explicitMime) {
  if (type === 'root') {
    return { extension: '', mimeType: 'inode/directory', icon: explicitIcon || 'computer' }
  }
  if (type === 'drive') {
    const lower = name.toLowerCase()
    const defaultIcon = lower.includes('recycle')
      ? 'trash'
      : lower.includes('network')
        ? 'network'
        : 'drive'
    return { extension: '', mimeType: 'inode/directory', icon: explicitIcon || defaultIcon }
  }
  if (type === 'folder') {
    return { extension: '', mimeType: 'inode/directory', icon: explicitIcon || 'folder' }
  }

  const ext = path.posix.extname(name).toLowerCase()
  const mimeType = explicitMime || MIME_BY_EXT[ext] || 'text/plain'
  const icon = explicitIcon || ICON_BY_EXT[ext] || 'file_text'
  return { extension: ext, mimeType, icon }
}

function validateNodeName(name) {
  const clean = String(name || '').trim()
  if (!clean) throw makeError('Node name is required', 400)
  if (clean.length > 120) throw makeError('Node name must be <= 120 characters', 400)
  if (clean === '.' || clean === '..') throw makeError('Invalid node name', 400)
  if (/[\\/\0]/.test(clean)) throw makeError('Node name cannot contain slashes or null bytes', 400)
  return clean
}

function sortNodes(nodes) {
  const rank = { root: 0, drive: 1, folder: 2, file: 3 }
  return [...nodes].sort((a, b) => {
    const ra = rank[a.type] ?? 9
    const rb = rank[b.type] ?? 9
    if (ra !== rb) return ra - rb
    return String(a.name).localeCompare(String(b.name), undefined, { sensitivity: 'base' })
  })
}

function buildTreeFromFlat(activeNodes, trashedNodes) {
  const byId = new Map()
  for (const n of activeNodes) {
    byId.set(String(n._id), { ...n, children: [] })
  }

  let rootNode = null
  for (const node of byId.values()) {
    if (node.type === 'root' || node.path === '/') {
      rootNode = node
      continue
    }
    const parent = node.parentId ? byId.get(String(node.parentId)) : null
    if (parent) {
      parent.children.push(node)
    }
  }

  // Sort children recursively
  for (const node of byId.values()) {
    node.children = sortNodes(node.children)
    if (node.path === '/Recycle Bin') {
      // Surface top-level trashed items under Recycle Bin view
      const trashedIds = new Set(trashedNodes.map((t) => String(t._id)))
      const topTrashed = trashedNodes.filter(
        (t) => !t.parentId || !trashedIds.has(String(t.parentId)) || t.path.split('/').length <= 3
      )
      node.children = sortNodes(topTrashed.map((t) => ({ ...t, children: [] })))
    }
  }

  return rootNode
}

export async function getTree() {
  const [activeNodes, trashedNodes] = await Promise.all([
    store.findVfsNodes({ isTrashed: false }),
    store.findVfsNodes({ isTrashed: true }),
  ])

  const tree = buildTreeFromFlat(activeNodes, trashedNodes)
  return {
    tree,
    nodes: sortNodes(activeNodes),
    trashed: sortNodes(trashedNodes),
    counts: {
      active: activeNodes.length,
      trashed: trashedNodes.length,
      total: activeNodes.length + trashedNodes.length,
    },
  }
}

export async function listNodes({ parentId, path: rawPath, trashed } = {}) {
  if (trashed === true || trashed === 'true') {
    const trashedNodes = await store.findVfsNodes({ isTrashed: true })
    return sortNodes(trashedNodes)
  }

  if (rawPath) {
    const normalized = normalizeVfsPath(rawPath)
    if (normalized.toLowerCase() === '/recycle bin') {
      const trashedNodes = await store.findVfsNodes({ isTrashed: true })
      return sortNodes(trashedNodes)
    }
    const target = await store.findVfsNodeByPath(normalized)
    if (!target) throw makeError(`Path not found: ${normalized}`, 404)
    const children = await store.findVfsNodes({ parentId: target._id, isTrashed: false })
    return sortNodes(children)
  }

  if (parentId) {
    const parent = await store.findVfsNodeById(parentId)
    if (!parent) throw makeError('Parent node not found', 404)
    if (parent.path === '/Recycle Bin') {
      const trashedNodes = await store.findVfsNodes({ isTrashed: true })
      return sortNodes(trashedNodes)
    }
    const children = await store.findVfsNodes({ parentId: parent._id, isTrashed: false })
    return sortNodes(children)
  }

  const root = await store.findVfsNodeByPath('/')
  if (!root) return []
  const drives = await store.findVfsNodes({ parentId: root._id, isTrashed: false })
  return sortNodes(drives)
}

export async function getNodeById(id) {
  const node = await store.findVfsNodeById(id)
  if (!node) throw makeError('VFS node not found', 404)
  return node
}

export async function resolvePath(rawPath, cwd = '/') {
  const normalized = normalizeVfsPath(rawPath, cwd)
  const node = await store.findVfsNodeByPath(normalized)
  if (!node) throw makeError(`No such file or directory: ${normalized}`, 404)
  let children = []
  if (node.path === '/Recycle Bin') {
    children = sortNodes(await store.findVfsNodes({ isTrashed: true }))
  } else if (node.type !== 'file') {
    children = sortNodes(await store.findVfsNodes({ parentId: node._id, isTrashed: false }))
  }
  return { node, children, path: normalized }
}

function joinChildPath(parentPath, childName) {
  return parentPath === '/' ? `/${childName}` : `${parentPath}/${childName}`
}

export async function createNode(payload = {}) {
  const type = payload.type || 'file'
  if (!['folder', 'file'].includes(type)) {
    throw makeError('Only "folder" or "file" nodes can be created via API', 400)
  }

  const name = validateNodeName(payload.name)
  const content = payload.content ?? ''
  if (Buffer.byteLength(content, 'utf8') > MAX_CONTENT_BYTES) {
    throw makeError('File content exceeds the 2MB limit', 400)
  }

  let parent = null
  if (payload.parentId) {
    parent = await store.findVfsNodeById(payload.parentId)
  } else if (payload.parentPath) {
    const normalizedParent = normalizeVfsPath(payload.parentPath)
    parent = await store.findVfsNodeByPath(normalizedParent)
  } else {
    parent = await store.findVfsNodeByPath('/C:')
  }

  if (!parent || parent.isTrashed) {
    throw makeError('Target parent folder not found', 404)
  }
  if (parent.type === 'file') {
    throw makeError('Cannot create a child inside a file', 400)
  }
  if (parent.type === 'root' || parent.path === '/Recycle Bin') {
    throw makeError('Cannot create nodes directly inside root or Recycle Bin', 400)
  }

  const existing = await store.findVfsNodeByParentAndName(parent._id, name, { isTrashed: false })
  if (existing) {
    throw makeError(`An item named "${name}" already exists in ${parent.path}`, 409)
  }

  const nodePath = joinChildPath(parent.path, name)
  const pathCollision = await store.findVfsNodeByPath(nodePath, { includeTrashed: true })
  if (pathCollision) {
    throw makeError(`Path already exists: ${nodePath}`, 409)
  }

  const meta = inferFileMetadata(name, type, payload.icon, payload.mimeType)
  const created = await store.createVfsNode({
    name,
    type,
    parentId: parent._id,
    path: nodePath,
    mimeType: meta.mimeType,
    extension: meta.extension,
    content: type === 'file' ? content : '',
    icon: meta.icon,
    isSystem: false,
    isTrashed: false,
    createdBy: payload.createdBy || 'user',
  })

  return created
}

async function assertNoCycle(nodeId, targetParentId) {
  if (String(nodeId) === String(targetParentId)) {
    throw makeError('Cannot move a folder into itself', 400)
  }
  const visited = new Set([String(nodeId)])
  let currentId = String(targetParentId)
  while (currentId) {
    if (visited.has(currentId)) {
      throw makeError('Cannot move a folder into one of its descendants', 400)
    }
    visited.add(currentId)
    const current = await store.findVfsNodeById(currentId)
    if (!current) break
    currentId = current.parentId ? String(current.parentId) : null
  }
}

async function collectSubtree(rootId) {
  const allNodes = await store.findVfsNodes({})
  const childrenByParent = new Map()
  for (const n of allNodes) {
    const pid = n.parentId ? String(n.parentId) : 'null'
    if (!childrenByParent.has(pid)) childrenByParent.set(pid, [])
    childrenByParent.get(pid).push(n)
  }

  const result = []
  const queue = [String(rootId)]
  const seen = new Set()
  while (queue.length > 0) {
    const currId = queue.shift()
    if (seen.has(currId)) continue
    seen.add(currId)
    const kids = childrenByParent.get(currId) || []
    for (const k of kids) {
      result.push(k)
      queue.push(String(k._id))
    }
  }
  return result
}

export async function updateNode(id, patch = {}) {
  const node = await store.findVfsNodeById(id)
  if (!node) throw makeError('VFS node not found', 404)
  if (node.isTrashed) {
    throw makeError('Cannot modify a trashed item; restore it first', 400)
  }

  const wantsRename = patch.name !== undefined && String(patch.name).trim() !== node.name
  const wantsMove = patch.parentId !== undefined || patch.targetPath !== undefined

  if (node.isSystem && (wantsRename || wantsMove)) {
    throw makeError('System drives and root cannot be renamed or moved', 403)
  }

  const nextName = patch.name !== undefined ? validateNodeName(patch.name) : node.name

  let nextParent = null
  if (patch.parentId !== undefined) {
    nextParent = await store.findVfsNodeById(patch.parentId)
  } else if (patch.targetPath !== undefined) {
    nextParent = await store.findVfsNodeByPath(normalizeVfsPath(patch.targetPath))
  } else if (node.parentId) {
    nextParent = await store.findVfsNodeById(node.parentId)
  }

  const parentChanged = Boolean(nextParent && String(nextParent._id) !== String(node.parentId))

  if (wantsMove) {
    if (!nextParent || nextParent.isTrashed) {
      throw makeError('Destination parent folder not found', 404)
    }
    if (nextParent.type === 'file') {
      throw makeError('Cannot move node into a file', 400)
    }
    if (nextParent.type === 'root' || nextParent.path === '/Recycle Bin') {
      throw makeError('Cannot move node into root or Recycle Bin', 400)
    }
    await assertNoCycle(node._id, nextParent._id)
  }

  if (wantsRename || parentChanged) {
    const targetParentId = nextParent ? nextParent._id : node.parentId
    const sibling = await store.findVfsNodeByParentAndName(targetParentId, nextName, {
      isTrashed: false,
    })
    if (sibling && String(sibling._id) !== String(node._id)) {
      throw makeError(`An item named "${nextName}" already exists in destination`, 409)
    }
  }

  const nextPath =
    wantsRename || parentChanged
      ? joinChildPath(nextParent ? nextParent.path : '/', nextName)
      : node.path

  if (nextPath !== node.path) {
    const pathCollision = await store.findVfsNodeByPath(nextPath, { includeTrashed: true })
    if (pathCollision && String(pathCollision._id) !== String(node._id)) {
      throw makeError(`Target path already exists: ${nextPath}`, 409)
    }
  }

  const updatePatch = {}
  if (wantsRename) {
    updatePatch.name = nextName
    if (node.type === 'file') {
      const meta = inferFileMetadata(nextName, 'file', patch.icon, patch.mimeType)
      updatePatch.extension = meta.extension
      updatePatch.mimeType = patch.mimeType || meta.mimeType
      updatePatch.icon = patch.icon || meta.icon
    }
  }
  if (parentChanged && nextParent) {
    updatePatch.parentId = nextParent._id
  }
  if (nextPath !== node.path) {
    updatePatch.path = nextPath
  }
  if (patch.content !== undefined) {
    if (node.type !== 'file') {
      throw makeError('Only files can have content', 400)
    }
    if (Buffer.byteLength(patch.content || '', 'utf8') > MAX_CONTENT_BYTES) {
      throw makeError('File content exceeds the 2MB limit', 400)
    }
    updatePatch.content = patch.content
  }
  if (patch.mimeType !== undefined) updatePatch.mimeType = patch.mimeType
  if (patch.icon !== undefined) updatePatch.icon = patch.icon

  const oldPrefix = node.path
  const updated = await store.updateVfsNode(node._id, updatePatch)

  // Cascade path updates to all descendants if folder path changed
  if (nextPath !== oldPrefix && node.type !== 'file') {
    const descendants = await collectSubtree(node._id)
    for (const child of descendants) {
      const suffix = child.path.startsWith(oldPrefix)
        ? child.path.slice(oldPrefix.length)
        : `/${child.name}`
      await store.updateVfsNode(child._id, { path: `${nextPath}${suffix}` })
    }
  }

  return updated
}

export async function deleteNode(id, { permanent = false } = {}) {
  const node = await store.findVfsNodeById(id)
  if (!node) throw makeError('VFS node not found', 404)
  if (node.isSystem) {
    throw makeError('System drives and root cannot be deleted', 403)
  }

  const descendants = node.type === 'file' ? [] : await collectSubtree(node._id)
  const allTargetIds = [String(node._id), ...descendants.map((d) => String(d._id))]

  if (permanent || node.isTrashed) {
    const deletedCount = await store.deleteVfsNodesByIds(allTargetIds)
    return {
      id: String(node._id),
      path: node.originalPath || node.path,
      permanent: true,
      deletedCount,
    }
  }

  // Soft-trash node + descendants, preserving originalParentId and originalPath
  const trashPrefix = `/.trash/${node._id}`
  const oldPrefix = node.path

  await store.updateVfsNode(node._id, {
    isTrashed: true,
    originalParentId: node.originalParentId || node.parentId,
    originalPath: node.originalPath || node.path,
    path: `${trashPrefix}/${node.name}`,
  })

  for (const child of descendants) {
    const rel = child.path.startsWith(oldPrefix)
      ? child.path.slice(oldPrefix.length)
      : `/${child.name}`
    await store.updateVfsNode(child._id, {
      isTrashed: true,
      originalParentId: child.originalParentId || child.parentId,
      originalPath: child.originalPath || child.path,
      path: `${trashPrefix}/${node.name}${rel}`,
    })
  }

  return {
    id: String(node._id),
    path: oldPrefix,
    permanent: false,
    deletedCount: allTargetIds.length,
  }
}

async function resolveUniqueRestoredName(parentId, desiredName, selfId) {
  const ext = path.posix.extname(desiredName)
  const base = ext ? desiredName.slice(0, -ext.length) : desiredName
  let candidate = desiredName
  let counter = 1

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const conflict = await store.findVfsNodeByParentAndName(parentId, candidate, {
      isTrashed: false,
    })
    if (!conflict || String(conflict._id) === String(selfId)) {
      return candidate
    }
    candidate = counter === 1 ? `${base} (restored)${ext}` : `${base} (restored ${counter})${ext}`
    counter += 1
  }
}

export async function restoreNode(id) {
  const node = await store.findVfsNodeById(id)
  if (!node) throw makeError('VFS node not found', 404)
  if (!node.isTrashed) throw makeError('Node is not in the Recycle Bin', 400)

  let targetParent = node.originalParentId
    ? await store.findVfsNodeById(node.originalParentId)
    : null

  if (!targetParent || targetParent.isTrashed || targetParent.type === 'file') {
    targetParent = await store.findVfsNodeByPath('/C:')
  }
  if (!targetParent) {
    throw makeError('Cannot find a valid restore destination', 500)
  }

  const restoredName = await resolveUniqueRestoredName(targetParent._id, node.name, node._id)
  const restoredPath = joinChildPath(targetParent.path, restoredName)
  const oldTrashPath = node.path

  const restoredNode = await store.updateVfsNode(node._id, {
    name: restoredName,
    parentId: targetParent._id,
    path: restoredPath,
    isTrashed: false,
    originalParentId: null,
    originalPath: null,
  })

  if (node.type !== 'file') {
    const descendants = await collectSubtree(node._id)
    for (const child of descendants) {
      const rel = child.path.startsWith(oldTrashPath)
        ? child.path.slice(oldTrashPath.length)
        : `/${child.name}`
      await store.updateVfsNode(child._id, {
        path: `${restoredPath}${rel}`,
        isTrashed: false,
        originalParentId: null,
        originalPath: null,
      })
    }
  }

  return restoredNode
}

export async function emptyRecycleBin() {
  const trashedNodes = await store.findVfsNodes({ isTrashed: true })
  const ids = trashedNodes.map((n) => String(n._id))
  const deletedCount = await store.deleteVfsNodesByIds(ids)
  return { deletedCount, deletedIds: ids }
}

export function isValidVfsId(id) {
  return typeof id === 'string' && mongoose.Types.ObjectId.isValid(id)
}
