// VFS domain model helpers: canonical paths, icons, file-type routing, and formatting
import { APPS } from '../constants/apps'

export const TEXT_EXTENSIONS = new Set([
  'txt', 'md', 'json', 'js', 'jsx', 'ts', 'tsx', 'css', 'html', 'sys', 'bat', 'log', 'ini', 'yml', 'yaml', 'env',
])

export const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp'])

export const CODE_EXTENSIONS = new Set(['js', 'jsx', 'ts', 'tsx', 'css', 'html', 'sys', 'bat', 'sh'])

export function normalizeVfsPath(inputPath) {
  if (!inputPath || typeof inputPath !== 'string') return '/'
  const cleaned = inputPath.replace(/\\/g, '/').replace(/\/+/g, '/').trim()
  if (!cleaned || cleaned === '/') return '/'
  const withoutTrailing = cleaned.endsWith('/') ? cleaned.slice(0, -1) : cleaned
  return withoutTrailing.startsWith('/') ? withoutTrailing : `/${withoutTrailing}`
}

export function getParentPath(nodePath) {
  const norm = normalizeVfsPath(nodePath)
  if (norm === '/') return '/'
  const idx = norm.lastIndexOf('/')
  return idx <= 0 ? '/' : norm.slice(0, idx)
}

export function getExtension(filename = '') {
  const parts = String(filename).split('.')
  if (parts.length < 2) return ''
  return parts.pop().toLowerCase()
}

export function inferMimeType(filename = '', type = 'file') {
  if (type !== 'file') return 'inode/directory'
  const ext = getExtension(filename)
  if (ext === 'png') return 'image/png'
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg'
  if (ext === 'json') return 'application/json'
  if (ext === 'md') return 'text/markdown'
  if (ext === 'html') return 'text/html'
  if (CODE_EXTENSIONS.has(ext)) return 'text/plain'
  return 'text/plain'
}

export function getVfsIconName(node, isOpen = false) {
  if (!node) return 'file_text'
  if (node.type === 'root') return 'computer'
  if (node.type === 'drive') {
    if (String(node.name).toLowerCase().includes('recycle') || node.path === '/Recycle Bin') {
      return Array.isArray(node.children) && node.children.length > 0 ? 'trash_full' : 'trash'
    }
    if (String(node.name).toLowerCase().includes('network')) return 'network'
    return 'drive'
  }
  if (node.type === 'folder') return isOpen ? 'folder_open' : 'folder'

  const ext = (node.extension || getExtension(node.name)).toLowerCase()
  if (IMAGE_EXTENSIONS.has(ext)) return 'file_image'
  if (ext === 'json') return 'file_json'
  if (CODE_EXTENSIONS.has(ext)) return 'file_code'
  return 'file_text'
}

export function getTargetAppForNode(node) {
  if (!node) return null
  if (node.type !== 'file') {
    return {
      appId: APPS.FILE_EXPLORER,
      launchProps: { path: node.path, nodeId: node.id || node._id },
    }
  }
  const ext = (node.extension || getExtension(node.name)).toLowerCase()
  if (IMAGE_EXTENSIONS.has(ext) || String(node.mimeType || '').startsWith('image/')) {
    return {
      appId: APPS.PAINT,
      launchProps: { fileId: node.id || node._id, filePath: node.path, fileName: node.name },
    }
  }
  return {
    appId: APPS.NOTEPAD,
    launchProps: { fileId: node.id || node._id, filePath: node.path, fileName: node.name },
  }
}

export function normalizeVfsNode(raw) {
  if (!raw) return null
  const id = String(raw._id || raw.id || raw.path || raw.name)
  const children = Array.isArray(raw.children) ? raw.children.map(normalizeVfsNode).filter(Boolean) : undefined
  return {
    ...raw,
    id,
    _id: raw._id || id,
    parentId: raw.parentId ? String(raw.parentId) : null,
    path: normalizeVfsPath(raw.path || `/${raw.name || ''}`),
    extension: raw.extension || (raw.type === 'file' ? getExtension(raw.name) : ''),
    children,
  }
}

export function formatBytes(bytes = 0) {
  const num = Number(bytes) || 0
  if (num < 1024) return `${num} B`
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`
  return `${(num / (1024 * 1024)).toFixed(2)} MB`
}

export function formatVfsDate(value) {
  if (!value) return '01/01/1998'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return d.toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' })
}

export function findNodeInTree(root, targetPathOrId) {
  if (!root || !targetPathOrId) return null
  const target = String(targetPathOrId)
  if (root.id === target || root._id === target || root.path === target) return root
  if (!Array.isArray(root.children)) return null
  for (const child of root.children) {
    const found = findNodeInTree(child, target)
    if (found) return found
  }
  return null
}

export function flattenVfsTree(root, out = []) {
  if (!root) return out
  out.push(root)
  if (Array.isArray(root.children)) {
    for (const child of root.children) {
      flattenVfsTree(child, out)
    }
  }
  return out
}
