// Virtual File System Controller — tree hydration, CRUD, Recycle Bin, path resolution, and Socket.IO sync
import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { vfsApi } from '../services/vfsApi'
import { socketService, SOCKET_EVENTS } from '../services/socketService'
import {
  normalizeVfsNode,
  normalizeVfsPath,
  getParentPath,
  inferMimeType,
  findNodeInTree,
  flattenVfsTree,
  getTargetAppForNode,
} from '../models/vfsModel'

export function useVfsController({ autoLoad = true } = {}) {
  const [tree, setTree] = useState(null)
  const [trashedNodes, setTrashedNodes] = useState([])
  const [loading, setLoading] = useState(Boolean(autoLoad))
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState(null)
  const [lastExternalEvent, setLastExternalEvent] = useState(null)

  const refreshTimerRef = useRef(null)

  const refreshTree = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading((prev) => prev || !tree)
    setSyncing(true)
    setError(null)
    try {
      const [treeRes, trashedRes] = await Promise.allSettled([
        vfsApi.getTree(),
        vfsApi.listNodes({ trashed: true }),
      ])

      if (treeRes.status === 'fulfilled' && treeRes.value) {
        const rawRoot = treeRes.value.tree || treeRes.value.root || treeRes.value
        setTree(normalizeVfsNode(rawRoot))
      } else if (treeRes.status === 'rejected') {
        setError(treeRes.reason?.message || 'Failed to load file system')
      }

      if (trashedRes.status === 'fulfilled') {
        const list = Array.isArray(trashedRes.value)
          ? trashedRes.value
          : trashedRes.value?.nodes || []
        setTrashedNodes(list.map(normalizeVfsNode).filter(Boolean))
      }
    } catch (err) {
      setError(err?.message || 'Failed to refresh file system')
    } finally {
      setLoading(false)
      setSyncing(false)
    }
  }, [tree])

  useEffect(() => {
    if (autoLoad) {
      refreshTree()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoLoad])

  // Real-time Socket.IO VFS synchronization
  useEffect(() => {
    const scheduleRefresh = (evtType, payload) => {
      setLastExternalEvent({
        type: evtType,
        payload,
        timestamp: Date.now(),
      })
      if (refreshTimerRef.current) {
        window.clearTimeout(refreshTimerRef.current)
      }
      refreshTimerRef.current = window.setTimeout(() => {
        refreshTree({ silent: true })
      }, 150)
    }

    const unsubs = [
      socketService.on(SOCKET_EVENTS.VFS_CREATED, (p) => scheduleRefresh('created', p)),
      socketService.on(SOCKET_EVENTS.VFS_UPDATED, (p) => scheduleRefresh('updated', p)),
      socketService.on(SOCKET_EVENTS.VFS_DELETED, (p) => scheduleRefresh('deleted', p)),
      socketService.on(SOCKET_EVENTS.VFS_RESTORED, (p) => scheduleRefresh('restored', p)),
      socketService.on(SOCKET_EVENTS.VFS_TREE_SYNC, (p) => scheduleRefresh('tree_sync', p)),
    ]

    return () => {
      if (refreshTimerRef.current) {
        window.clearTimeout(refreshTimerRef.current)
      }
      unsubs.forEach((fn) => fn())
    }
  }, [refreshTree])

  const resolvePath = useCallback(
    async (inputPath) => {
      const norm = normalizeVfsPath(inputPath)
      const local = findNodeInTree(tree, norm)
      if (local && local.type !== 'file') return local
      const res = await vfsApi.resolvePath(norm)
      return normalizeVfsNode(res?.node || res)
    },
    [tree]
  )

  const getNode = useCallback(async (id) => {
    const res = await vfsApi.getNode(id)
    return normalizeVfsNode(res?.node || res)
  }, [])

  const listChildren = useCallback(
    async (pathOrId = '/', { trashed = false } = {}) => {
      if (trashed) {
        const res = await vfsApi.listNodes({ trashed: true })
        const list = Array.isArray(res) ? res : res?.nodes || []
        const normalized = list.map(normalizeVfsNode).filter(Boolean)
        setTrashedNodes(normalized)
        return normalized
      }

      const norm = String(pathOrId).startsWith('/') ? normalizeVfsPath(pathOrId) : pathOrId
      if (norm === '/Recycle Bin') {
        const res = await vfsApi.listNodes({ trashed: true })
        const list = Array.isArray(res) ? res : res?.nodes || []
        const normalized = list.map(normalizeVfsNode).filter(Boolean)
        setTrashedNodes(normalized)
        return normalized
      }

      const local = findNodeInTree(tree, norm)
      if (local && Array.isArray(local.children)) {
        return local.children
      }

      const query = String(norm).startsWith('/') ? { path: norm } : { parentId: norm }
      const res = await vfsApi.listNodes(query)
      const list = Array.isArray(res) ? res : res?.nodes || []
      return list.map(normalizeVfsNode).filter(Boolean)
    },
    [tree]
  )

  const createFolder = useCallback(
    async ({ parentId, parentPath = '/C:', name, icon }) => {
      let resolvedParentId = parentId
      if (!resolvedParentId && parentPath) {
        const parentNode = findNodeInTree(tree, normalizeVfsPath(parentPath)) || (await resolvePath(parentPath))
        resolvedParentId = parentNode?.id || parentNode?._id
      }
      const created = await vfsApi.createNode({
        name,
        type: 'folder',
        parentId: resolvedParentId,
        parentPath: resolvedParentId ? undefined : normalizeVfsPath(parentPath),
        icon,
      })
      await refreshTree({ silent: true })
      return normalizeVfsNode(created?.node || created)
    },
    [tree, resolvePath, refreshTree]
  )

  const createFile = useCallback(
    async ({ parentId, parentPath = '/C:/Documents', name, content = '', mimeType, icon }) => {
      let resolvedParentId = parentId
      if (!resolvedParentId && parentPath) {
        const parentNode = findNodeInTree(tree, normalizeVfsPath(parentPath)) || (await resolvePath(parentPath))
        resolvedParentId = parentNode?.id || parentNode?._id
      }
      const created = await vfsApi.createNode({
        name,
        type: 'file',
        parentId: resolvedParentId,
        parentPath: resolvedParentId ? undefined : normalizeVfsPath(parentPath),
        content,
        mimeType: mimeType || inferMimeType(name, 'file'),
        icon,
      })
      await refreshTree({ silent: true })
      return normalizeVfsNode(created?.node || created)
    },
    [tree, resolvePath, refreshTree]
  )

  const saveFile = useCallback(
    async (id, { content, name, mimeType } = {}) => {
      const updated = await vfsApi.updateNode(id, {
        ...(content !== undefined ? { content } : {}),
        ...(name !== undefined ? { name } : {}),
        ...(mimeType !== undefined ? { mimeType } : {}),
      })
      await refreshTree({ silent: true })
      return normalizeVfsNode(updated?.node || updated)
    },
    [refreshTree]
  )

  const saveFileAtPath = useCallback(
    async (filePath, content, { mimeType, overwrite = true } = {}) => {
      const norm = normalizeVfsPath(filePath)
      const existing = findNodeInTree(tree, norm)
      if (existing) {
        if (!overwrite) {
          throw new Error(`File already exists: ${norm}`)
        }
        return saveFile(existing.id, { content, mimeType })
      }
      const parentPath = getParentPath(norm)
      const fileName = norm.split('/').pop()
      return createFile({
        parentPath,
        name: fileName,
        content,
        mimeType: mimeType || inferMimeType(fileName, 'file'),
      })
    },
    [tree, saveFile, createFile]
  )

  const renameNode = useCallback(
    async (id, name) => {
      const updated = await vfsApi.updateNode(id, { name })
      await refreshTree({ silent: true })
      return normalizeVfsNode(updated?.node || updated)
    },
    [refreshTree]
  )

  const moveNode = useCallback(
    async (id, targetParentId) => {
      const updated = await vfsApi.updateNode(id, { parentId: targetParentId })
      await refreshTree({ silent: true })
      return normalizeVfsNode(updated?.node || updated)
    },
    [refreshTree]
  )

  const deleteNode = useCallback(
    async (id, { permanent = false } = {}) => {
      const res = await vfsApi.deleteNode(id, { permanent })
      await refreshTree({ silent: true })
      return res
    },
    [refreshTree]
  )

  const restoreNode = useCallback(
    async (id) => {
      const res = await vfsApi.restoreNode(id)
      await refreshTree({ silent: true })
      return normalizeVfsNode(res?.node || res)
    },
    [refreshTree]
  )

  const emptyRecycleBin = useCallback(async () => {
    const res = await vfsApi.emptyRecycleBin()
    await refreshTree({ silent: true })
    return res
  }, [refreshTree])

  const allNodes = useMemo(() => flattenVfsTree(tree), [tree])

  return {
    tree,
    allNodes,
    nodeCount: allNodes.length,
    trashedNodes,
    loading,
    syncing,
    error,
    lastExternalEvent,
    refreshTree,
    resolvePath,
    getNode,
    listChildren,
    createFolder,
    createFile,
    saveFile,
    saveFileAtPath,
    renameNode,
    moveNode,
    deleteNode,
    restoreNode,
    emptyRecycleBin,
    getLaunchTarget: getTargetAppForNode,
  }
}

export default useVfsController
