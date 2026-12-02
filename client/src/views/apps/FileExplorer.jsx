// apps/FileExplorer.jsx — Dynamic MongoDB VFS Explorer with Win98 chrome and realtime Socket.IO sync
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useVfsController } from '../../controllers/useVfsController'
import { useOs } from '../../controllers/OsContext'
import { APPS } from '../../constants/apps'
import { PixelIcon } from '../components/PixelIcon'
import {
  normalizeVfsPath,
  getParentPath,
  getVfsIconName,
  getTargetAppForNode,
  formatBytes,
  formatVfsDate,
  findNodeInTree,
} from '../../models/vfsModel'

function formatDisplayAddress(vfsPath) {
  const norm = normalizeVfsPath(vfsPath)
  if (norm === '/') return '/My Computer'
  const parts = norm.split('/').filter(Boolean)
  const mapped = parts.map((seg, idx) => {
    if (idx === 0) {
      if (seg.toUpperCase() === 'C:') return 'C: Drive'
      if (seg.toUpperCase() === 'D:') return 'D: Downloads'
    }
    return seg
  })
  return `/My Computer/${mapped.join('/')}`
}

function parseAddressInput(rawInput) {
  let input = String(rawInput || '').trim().replace(/\\/g, '/')
  if (!input || /^\/?my computer\/?$/i.test(input)) return '/'
  input = input.replace(/^\/?my computer\/?/i, '/')
  input = input
    .replace(/^\/?c:\s*drive(?=\/|$)/i, '/C:')
    .replace(/^\/?d:\s*downloads(?=\/|$)/i, '/D:')
  if (/^[A-Za-z]:($|\/)/.test(input)) {
    input = `/${input}`
  }
  return normalizeVfsPath(input)
}

function TreeNode({ node, level = 0, currentPath, onNavigate }) {
  const [expanded, setExpanded] = useState(level < 2)
  const folderChildren = useMemo(
    () =>
      Array.isArray(node.children)
        ? node.children.filter((c) => c.type !== 'file')
        : [],
    [node.children]
  )
  const hasSubfolders = folderChildren.length > 0
  const isSelected = currentPath === node.path

  useEffect(() => {
    if (
      currentPath &&
      node.path &&
      currentPath !== node.path &&
      (node.path === '/' || currentPath.startsWith(`${node.path}/`))
    ) {
      setExpanded(true)
    }
  }, [currentPath, node.path])

  return (
    <div>
      <div
        className="flex items-center gap-1 cursor-pointer px-1 select-none"
        style={{
          paddingLeft: level * 14 + 4,
          background: isSelected ? 'var(--os-selection-bg)' : 'transparent',
          color: isSelected ? 'var(--os-selection-text)' : 'var(--os-text)',
          fontFamily: "'Press Start 2P', monospace",
          fontSize: 7,
          height: 22,
        }}
        onClick={(e) => {
          e.stopPropagation()
          onNavigate(node.path)
        }}
      >
        {hasSubfolders ? (
          <span
            onClick={(e) => {
              e.stopPropagation()
              setExpanded((prev) => !prev)
            }}
            style={{
              width: 10,
              fontSize: 8,
              textAlign: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
            title={expanded ? 'Collapse' : 'Expand'}
          >
            {expanded ? '▼' : '▶'}
          </span>
        ) : (
          <span style={{ width: 10, flexShrink: 0 }} />
        )}
        <PixelIcon
          name={getVfsIconName(node, expanded && isSelected)}
          size={16}
          selected={isSelected}
        />
        <span className="truncate">{node.name}</span>
      </div>
      {expanded &&
        hasSubfolders &&
        folderChildren.map((child) => (
          <TreeNode
            key={child.id || child.path}
            node={child}
            level={level + 1}
            currentPath={currentPath}
            onNavigate={onNavigate}
          />
        ))}
    </div>
  )
}

export default function FileExplorer({ launchProps, onUpdateTitle, onOpenApp }) {
  const {
    tree,
    trashedNodes,
    loading,
    syncing,
    error,
    lastExternalEvent,
    refreshTree,
    resolvePath,
    createFolder,
    createFile,
    renameNode,
    deleteNode,
    restoreNode,
    emptyRecycleBin,
  } = useVfsController({ autoLoad: true })

  const { openApp: contextOpenApp, playSfx, pushToast } = useOs()
  const launchApp = onOpenApp || contextOpenApp

  const initialPath = normalizeVfsPath(
    launchProps?.path || launchProps?.filePath || '/'
  )

  const [history, setHistory] = useState([initialPath])
  const [historyIdx, setHistoryIdx] = useState(0)
  const [addressText, setAddressText] = useState(formatDisplayAddress(initialPath))
  const [selectedId, setSelectedId] = useState(null)
  const [view, setView] = useState('icons') // 'icons' | 'list'
  const [menuOpen, setMenuOpen] = useState(null)
  const [busyAction, setBusyAction] = useState(false)

  // Modal state: { type: 'newFolder' | 'newFile' | 'rename' | 'delete' | 'emptyBin', value?: string, node?: object }
  const [modal, setModal] = useState(null)
  const modalInputRef = useRef(null)
  const lastLaunchSigRef = useRef(null)

  const currentPath = history[historyIdx] || '/'
  const isRecycleBin = currentPath.toLowerCase() === '/recycle bin'

  const navigateTo = useCallback(
    (targetPath, { pushHistory = true } = {}) => {
      const norm = normalizeVfsPath(targetPath)
      setSelectedId(null)
      setAddressText(formatDisplayAddress(norm))
      if (!pushHistory) return
      setHistory((prev) => {
        const curr = prev[historyIdx]
        if (curr === norm) return prev
        const sliced = prev.slice(0, historyIdx + 1)
        const next = [...sliced, norm]
        setHistoryIdx(next.length - 1)
        return next
      })
    },
    [historyIdx]
  )

  // Handle incoming launchProps (e.g., opening a folder from Desktop/Terminal)
  useEffect(() => {
    const reqPath = launchProps?.path || launchProps?.filePath
    const reqId = launchProps?.nodeId || launchProps?.fileId
    if (!reqPath && !reqId) return
    const sig = `${reqPath || ''}:${reqId || ''}`
    if (lastLaunchSigRef.current === sig) return
    lastLaunchSigRef.current = sig

    if (reqPath) {
      navigateTo(reqPath)
    } else if (reqId && tree) {
      const found = findNodeInTree(tree, String(reqId))
      if (found && found.type !== 'file') {
        navigateTo(found.path)
      }
    }
  }, [launchProps, tree, navigateTo])

  // Sync address bar & window title whenever currentPath changes
  useEffect(() => {
    const formatted = formatDisplayAddress(currentPath)
    setAddressText(formatted)
    if (typeof onUpdateTitle === 'function') {
      const label = currentPath === '/' ? 'My Computer' : formatted.split('/').pop()
      onUpdateTitle(`${label} - File Explorer`)
    }
  }, [currentPath, onUpdateTitle])

  // Focus modal input when modal opens
  useEffect(() => {
    if (modal && modalInputRef.current) {
      modalInputRef.current.focus()
      modalInputRef.current.select?.()
    }
  }, [modal])

  const currentNode = useMemo(() => {
    if (!tree) return null
    return findNodeInTree(tree, currentPath)
  }, [tree, currentPath])

  // Keep currentPath valid if an external Socket.IO deletion removed the open folder
  useEffect(() => {
    if (!tree || isRecycleBin) return
    if (!currentNode && currentPath !== '/') {
      const fallback = findNodeInTree(tree, getParentPath(currentPath)) ? getParentPath(currentPath) : '/'
      navigateTo(fallback)
    }
  }, [tree, currentNode, currentPath, isRecycleBin, navigateTo])

  const items = useMemo(() => {
    if (isRecycleBin) {
      return trashedNodes || []
    }
    if (!currentNode) {
      return tree?.children || []
    }
    return Array.isArray(currentNode.children) ? currentNode.children : []
  }, [isRecycleBin, trashedNodes, currentNode, tree])

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedId) || null,
    [items, selectedId]
  )

  useEffect(() => {
    if (selectedId && !items.some((item) => item.id === selectedId)) {
      setSelectedId(null)
    }
  }, [items, selectedId])

  const canGoBack = historyIdx > 0
  const canGoForward = historyIdx < history.length - 1
  const canGoUp = currentPath !== '/'
  const canCreateHere = Boolean(
    currentNode &&
      currentNode.type !== 'root' &&
      currentNode.type !== 'file' &&
      !isRecycleBin
  )
  const canMutateSelected = Boolean(selectedItem && !selectedItem.isSystem)

  const handleBack = () => {
    if (!canGoBack) return
    playSfx('click')
    setHistoryIdx((idx) => Math.max(0, idx - 1))
    setSelectedId(null)
  }

  const handleForward = () => {
    if (!canGoForward) return
    playSfx('click')
    setHistoryIdx((idx) => Math.min(history.length - 1, idx + 1))
    setSelectedId(null)
  }

  const handleUp = () => {
    if (!canGoUp) return
    playSfx('click')
    navigateTo(getParentPath(currentPath))
  }

  const handleRefresh = async () => {
    playSfx('click')
    await refreshTree({ silent: false })
  }

  const handleAddressSubmit = async (e) => {
    e.preventDefault()
    const target = parseAddressInput(addressText)
    if (target.toLowerCase() === '/recycle bin') {
      navigateTo('/Recycle Bin')
      return
    }
    const local = findNodeInTree(tree, target)
    if (local) {
      if (local.type === 'file') {
        handleOpenItem(local)
      } else {
        navigateTo(local.path)
      }
      return
    }
    try {
      const resolved = await resolvePath(target)
      if (resolved) {
        if (resolved.type === 'file') {
          handleOpenItem(resolved)
        } else {
          navigateTo(resolved.path)
        }
        return
      }
    } catch {
      // handled below
    }
    playSfx('error')
    pushToast({
      title: 'File Explorer',
      message: `Cannot find path "${addressText}".`,
      type: 'error',
      iconName: 'error',
    })
    setAddressText(formatDisplayAddress(currentPath))
  }

  const handleOpenItem = useCallback(
    (item) => {
      if (!item) return
      playSfx('click')

      if (isRecycleBin || item.isTrashed) {
        setModal({ type: 'restorePrompt', node: item })
        return
      }

      if (item.type !== 'file') {
        navigateTo(item.path)
        return
      }

      const target = getTargetAppForNode(item)
      if (!target || typeof launchApp !== 'function') return

      const ext = (item.extension || '').toLowerCase()
      const isImage =
        ext === 'png' ||
        ext === 'jpg' ||
        ext === 'jpeg' ||
        ext === 'gif' ||
        ext === 'bmp' ||
        ext === 'webp' ||
        String(item.mimeType || '').startsWith('image/')

      const appId = isImage ? APPS.PAINT : APPS.NOTEPAD
      launchApp(appId, {
        nodeId: item.id,
        path: item.path,
        fileId: item.id,
        filePath: item.path,
        fileName: item.name,
      })
    },
    [isRecycleBin, launchApp, navigateTo, playSfx]
  )

  const openNewFolderModal = () => {
    setMenuOpen(null)
    if (!canCreateHere) {
      playSfx('error')
      pushToast({
        title: 'File Explorer',
        message: 'Open C: Drive, D: Downloads, or Network before creating a folder.',
        type: 'warning',
        iconName: 'warning',
      })
      return
    }
    setModal({ type: 'newFolder', value: 'New Folder' })
  }

  const openNewFileModal = () => {
    setMenuOpen(null)
    if (!canCreateHere) {
      playSfx('error')
      pushToast({
        title: 'File Explorer',
        message: 'Open C: Drive, D: Downloads, or Network before creating a file.',
        type: 'warning',
        iconName: 'warning',
      })
      return
    }
    setModal({ type: 'newFile', value: 'New Document.txt' })
  }

  const openRenameModal = () => {
    setMenuOpen(null)
    if (!canMutateSelected) return
    setModal({ type: 'rename', value: selectedItem.name, node: selectedItem })
  }

  const openDeleteModal = () => {
    setMenuOpen(null)
    if (!canMutateSelected) return
    setModal({ type: 'delete', node: selectedItem })
  }

  const handleRestoreSelected = async (targetNode = selectedItem) => {
    if (!targetNode) return
    setBusyAction(true)
    try {
      const restored = await restoreNode(targetNode.id)
      playSfx('notify')
      pushToast({
        title: 'Recycle Bin',
        message: `Restored "${restored?.name || targetNode.name}" to ${restored?.path || 'original folder'}.`,
        iconName: 'check',
      })
      setSelectedId(null)
      setModal(null)
    } catch (err) {
      playSfx('error')
      pushToast({
        title: 'Restore Failed',
        message: err?.message || 'Unable to restore item.',
        type: 'error',
        iconName: 'error',
      })
    } finally {
      setBusyAction(false)
    }
  }

  const handleModalSubmit = async (e) => {
    e?.preventDefault()
    if (!modal || busyAction) return
    setBusyAction(true)
    try {
      if (modal.type === 'newFolder') {
        const name = String(modal.value || '').trim()
        if (!name) throw new Error('Folder name cannot be empty')
        const created = await createFolder({
          parentId: currentNode?.id,
          parentPath: currentPath,
          name,
        })
        playSfx('click')
        setSelectedId(created?.id || null)
        pushToast({
          title: 'File Explorer',
          message: `Created folder "${name}".`,
          iconName: 'new_folder',
        })
      } else if (modal.type === 'newFile') {
        const name = String(modal.value || '').trim()
        if (!name) throw new Error('File name cannot be empty')
        const created = await createFile({
          parentId: currentNode?.id,
          parentPath: currentPath,
          name,
          content: '',
        })
        playSfx('click')
        setSelectedId(created?.id || null)
        pushToast({
          title: 'File Explorer',
          message: `Created file "${name}".`,
          iconName: 'new_file',
        })
      } else if (modal.type === 'rename' && modal.node) {
        const name = String(modal.value || '').trim()
        if (!name) throw new Error('Name cannot be empty')
        if (name !== modal.node.name) {
          await renameNode(modal.node.id, name)
          playSfx('click')
          pushToast({
            title: 'File Explorer',
            message: `Renamed to "${name}".`,
            iconName: 'check',
          })
        }
      } else if (modal.type === 'delete' && modal.node) {
        const permanent = Boolean(isRecycleBin || modal.node.isTrashed)
        await deleteNode(modal.node.id, { permanent })
        playSfx('click')
        setSelectedId(null)
        pushToast({
          title: permanent ? 'Deleted Permanently' : 'Moved to Recycle Bin',
          message: `"${modal.node.name}" ${permanent ? 'was permanently deleted.' : 'was moved to Recycle Bin.'}`,
          iconName: 'trash',
        })
      } else if (modal.type === 'emptyBin') {
        const res = await emptyRecycleBin()
        playSfx('notify')
        setSelectedId(null)
        pushToast({
          title: 'Recycle Bin Emptied',
          message: `Removed ${res?.deletedCount ?? trashedNodes.length} item(s).`,
          iconName: 'trash',
        })
      } else if (modal.type === 'restorePrompt' && modal.node) {
        await handleRestoreSelected(modal.node)
        return
      }
      setModal(null)
    } catch (err) {
      playSfx('error')
      pushToast({
        title: 'File Explorer Error',
        message: err?.message || 'Operation failed.',
        type: 'error',
        iconName: 'error',
      })
    } finally {
      setBusyAction(false)
    }
  }

  const handleKeyDown = (e) => {
    if (modal) {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setModal(null)
      }
      return
    }
    if (document.activeElement?.tagName === 'INPUT') return

    if (e.key === 'F2' && canMutateSelected) {
      e.preventDefault()
      openRenameModal()
    } else if (e.key === 'Delete' && canMutateSelected) {
      e.preventDefault()
      openDeleteModal()
    } else if (e.key === 'Enter' && selectedItem) {
      e.preventDefault()
      handleOpenItem(selectedItem)
    } else if (e.key === 'Backspace' && canGoUp) {
      e.preventDefault()
      handleUp()
    }
  }

  return (
    <div
      className="flex flex-col h-full outline-none relative"
      style={{ background: 'var(--os-surface)', color: 'var(--os-text)' }}
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      {/* Menu Bar */}
      <div className="menu-bar relative" style={{ zIndex: 4001 }}>
        {['File', 'Edit', 'View', 'Go', 'Help'].map((m) => (
          <div
            key={m}
            className={`menu-item ${menuOpen === m ? 'active' : ''}`}
            onClick={() => setMenuOpen((prev) => (prev === m ? null : m))}
            onMouseEnter={() => menuOpen && setMenuOpen(m)}
          >
            {m}
          </div>
        ))}

        {menuOpen === 'File' && (
          <div className="dropdown-menu" style={{ top: '100%', left: 2 }}>
            <div
              className={`dropdown-item ${!canCreateHere ? 'disabled' : ''}`}
              onClick={() => canCreateHere && openNewFolderModal()}
            >
              <PixelIcon name="new_folder" size={16} /> New Folder...
            </div>
            <div
              className={`dropdown-item ${!canCreateHere ? 'disabled' : ''}`}
              onClick={() => canCreateHere && openNewFileModal()}
            >
              <PixelIcon name="new_file" size={16} /> New Text File...
            </div>
            <div className="dropdown-divider" />
            <div
              className={`dropdown-item ${!selectedItem ? 'disabled' : ''}`}
              onClick={() => {
                if (!selectedItem) return
                setMenuOpen(null)
                handleOpenItem(selectedItem)
              }}
            >
              <PixelIcon name="folder_open" size={16} /> Open
            </div>
            {isRecycleBin ? (
              <>
                <div
                  className={`dropdown-item ${!selectedItem ? 'disabled' : ''}`}
                  onClick={() => {
                    if (!selectedItem) return
                    setMenuOpen(null)
                    handleRestoreSelected(selectedItem)
                  }}
                >
                  <PixelIcon name="refresh" size={16} /> Restore
                </div>
                <div
                  className={`dropdown-item ${trashedNodes.length === 0 ? 'disabled' : ''}`}
                  onClick={() => {
                    if (trashedNodes.length === 0) return
                    setMenuOpen(null)
                    setModal({ type: 'emptyBin' })
                  }}
                >
                  <PixelIcon name="trash" size={16} /> Empty Recycle Bin
                </div>
              </>
            ) : (
              <>
                <div
                  className={`dropdown-item ${!canMutateSelected ? 'disabled' : ''}`}
                  onClick={() => canMutateSelected && openRenameModal()}
                >
                  <PixelIcon name="file_text" size={16} /> Rename...
                </div>
                <div
                  className={`dropdown-item ${!canMutateSelected ? 'disabled' : ''}`}
                  onClick={() => canMutateSelected && openDeleteModal()}
                >
                  <PixelIcon name="delete" size={16} /> Delete
                </div>
              </>
            )}
            <div className="dropdown-divider" />
            <div
              className="dropdown-item"
              onClick={() => {
                setMenuOpen(null)
                handleRefresh()
              }}
            >
              <PixelIcon name="refresh" size={16} /> Refresh
            </div>
          </div>
        )}

        {menuOpen === 'Edit' && (
          <div className="dropdown-menu" style={{ top: '100%', left: 42 }}>
            <div
              className={`dropdown-item ${!canMutateSelected || isRecycleBin ? 'disabled' : ''}`}
              onClick={() => canMutateSelected && !isRecycleBin && openRenameModal()}
            >
              Rename (F2)
            </div>
            <div
              className={`dropdown-item ${!canMutateSelected ? 'disabled' : ''}`}
              onClick={() => canMutateSelected && openDeleteModal()}
            >
              {isRecycleBin ? 'Delete Permanently' : 'Move to Recycle Bin (Del)'}
            </div>
            <div className="dropdown-divider" />
            <div
              className="dropdown-item"
              onClick={() => {
                setSelectedId(null)
                setMenuOpen(null)
              }}
            >
              Clear Selection
            </div>
          </div>
        )}

        {menuOpen === 'View' && (
          <div className="dropdown-menu" style={{ top: '100%', left: 82 }}>
            <div
              className="dropdown-item"
              onClick={() => {
                setView('icons')
                setMenuOpen(null)
              }}
            >
              <span>{view === 'icons' ? '✓' : ' '}</span> Large Icons
            </div>
            <div
              className="dropdown-item"
              onClick={() => {
                setView('list')
                setMenuOpen(null)
              }}
            >
              <span>{view === 'list' ? '✓' : ' '}</span> Details List
            </div>
            <div className="dropdown-divider" />
            <div
              className="dropdown-item"
              onClick={() => {
                setMenuOpen(null)
                handleRefresh()
              }}
            >
              <PixelIcon name="refresh" size={16} /> Refresh VFS
            </div>
          </div>
        )}

        {menuOpen === 'Go' && (
          <div className="dropdown-menu" style={{ top: '100%', left: 122 }}>
            <div
              className={`dropdown-item ${!canGoBack ? 'disabled' : ''}`}
              onClick={() => {
                if (!canGoBack) return
                setMenuOpen(null)
                handleBack()
              }}
            >
              <PixelIcon name="back" size={16} /> Back
            </div>
            <div
              className={`dropdown-item ${!canGoForward ? 'disabled' : ''}`}
              onClick={() => {
                if (!canGoForward) return
                setMenuOpen(null)
                handleForward()
              }}
            >
              <PixelIcon name="forward" size={16} /> Forward
            </div>
            <div
              className={`dropdown-item ${!canGoUp ? 'disabled' : ''}`}
              onClick={() => {
                if (!canGoUp) return
                setMenuOpen(null)
                handleUp()
              }}
            >
              <PixelIcon name="up" size={16} /> Up One Level
            </div>
            <div className="dropdown-divider" />
            <div
              className="dropdown-item"
              onClick={() => {
                setMenuOpen(null)
                navigateTo('/')
              }}
            >
              <PixelIcon name="computer" size={16} /> My Computer
            </div>
            <div
              className="dropdown-item"
              onClick={() => {
                setMenuOpen(null)
                navigateTo('/C:')
              }}
            >
              <PixelIcon name="drive" size={16} /> C: Drive
            </div>
            <div
              className="dropdown-item"
              onClick={() => {
                setMenuOpen(null)
                navigateTo('/C:/Documents')
              }}
            >
              <PixelIcon name="folder" size={16} /> Documents
            </div>
            <div
              className="dropdown-item"
              onClick={() => {
                setMenuOpen(null)
                navigateTo('/C:/Pictures')
              }}
            >
              <PixelIcon name="folder" size={16} /> Pictures
            </div>
            <div
              className="dropdown-item"
              onClick={() => {
                setMenuOpen(null)
                navigateTo('/Recycle Bin')
              }}
            >
              <PixelIcon name={trashedNodes.length > 0 ? 'trash_full' : 'trash'} size={16} /> Recycle Bin
            </div>
          </div>
        )}

        {menuOpen === 'Help' && (
          <div className="dropdown-menu" style={{ top: '100%', left: 156 }}>
            <div
              className="dropdown-item"
              onClick={() => {
                setMenuOpen(null)
                pushToast({
                  title: 'File Explorer',
                  message: 'Double-click folders to browse, .txt/.json/.md for Notepad, .png for Paint.',
                  iconName: 'info',
                })
              }}
            >
              <PixelIcon name="info" size={16} /> Explorer Tips
            </div>
          </div>
        )}
      </div>

      {menuOpen && (
        <div
          className="fixed inset-0"
          style={{ zIndex: 3999 }}
          onClick={() => setMenuOpen(null)}
        />
      )}

      {/* Navigation & Action Toolbar */}
      <div
        className="flex flex-wrap items-center gap-1 p-1"
        style={{ borderBottom: '1px solid var(--os-border-dark)' }}
      >
        <button
          className="pixel-btn"
          style={{ width: 26, height: 24, padding: 0 }}
          onClick={handleBack}
          disabled={!canGoBack}
          title="Back"
        >
          <PixelIcon name="back" size={16} />
        </button>
        <button
          className="pixel-btn"
          style={{ width: 26, height: 24, padding: 0 }}
          onClick={handleForward}
          disabled={!canGoForward}
          title="Forward"
        >
          <PixelIcon name="forward" size={16} />
        </button>
        <button
          className="pixel-btn"
          style={{ width: 26, height: 24, padding: 0 }}
          onClick={handleUp}
          disabled={!canGoUp}
          title="Up (Backspace)"
        >
          <PixelIcon name="up" size={16} />
        </button>
        <button
          className="pixel-btn"
          style={{ width: 26, height: 24, padding: 0 }}
          onClick={handleRefresh}
          title="Refresh VFS"
        >
          <PixelIcon name="refresh" size={16} />
        </button>

        <div
          style={{
            width: 2,
            height: 20,
            borderLeft: '1px solid var(--os-border-dark)',
            borderRight: '1px solid var(--os-border-light)',
            margin: '0 2px',
          }}
        />

        {isRecycleBin ? (
          <>
            <button
              className="pixel-btn"
              style={{ height: 24 }}
              onClick={() => handleRestoreSelected(selectedItem)}
              disabled={!selectedItem || busyAction}
              title="Restore selected item"
            >
              <PixelIcon name="refresh" size={16} /> Restore
            </button>
            <button
              className="pixel-btn"
              style={{ height: 24 }}
              onClick={() => setModal({ type: 'emptyBin' })}
              disabled={trashedNodes.length === 0 || busyAction}
              title="Empty Recycle Bin"
            >
              <PixelIcon name="trash" size={16} /> Empty Bin
            </button>
            <button
              className="pixel-btn"
              style={{ height: 24 }}
              onClick={openDeleteModal}
              disabled={!selectedItem || busyAction}
              title="Permanently Delete"
            >
              <PixelIcon name="delete" size={16} /> Delete
            </button>
          </>
        ) : (
          <>
            <button
              className="pixel-btn"
              style={{ height: 24 }}
              onClick={openNewFolderModal}
              disabled={!canCreateHere}
              title="New Folder"
            >
              <PixelIcon name="new_folder" size={16} /> Folder
            </button>
            <button
              className="pixel-btn"
              style={{ height: 24 }}
              onClick={openNewFileModal}
              disabled={!canCreateHere}
              title="New Text File"
            >
              <PixelIcon name="new_file" size={16} /> File
            </button>
            <button
              className="pixel-btn"
              style={{ height: 24 }}
              onClick={openRenameModal}
              disabled={!canMutateSelected}
              title="Rename (F2)"
            >
              Rename
            </button>
            <button
              className="pixel-btn"
              style={{ height: 24 }}
              onClick={openDeleteModal}
              disabled={!canMutateSelected}
              title="Delete (Del)"
            >
              <PixelIcon name="delete" size={16} />
            </button>
          </>
        )}

        <div className="flex-1" />

        <div className="flex gap-1">
          <button
            className={`pixel-btn ${view === 'icons' ? 'pressed' : ''}`}
            onClick={() => setView('icons')}
            style={{ height: 24, padding: '2px 6px' }}
            title="Icons View"
          >
            Icons
          </button>
          <button
            className={`pixel-btn ${view === 'list' ? 'pressed' : ''}`}
            onClick={() => setView('list')}
            style={{ height: 24, padding: '2px 6px' }}
            title="List View"
          >
            List
          </button>
        </div>
      </div>

      {/* Address Bar */}
      <form
        onSubmit={handleAddressSubmit}
        className="flex items-center gap-2 px-2 py-1"
        style={{ borderBottom: '1px solid var(--os-border-dark)' }}
      >
        <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7 }}>
          Address
        </span>
        <div
          className="flex-1 pixel-border-in flex items-center gap-1 px-2"
          style={{ background: 'var(--os-input-bg)', height: 22 }}
        >
          <PixelIcon
            name={
              isRecycleBin
                ? trashedNodes.length > 0
                  ? 'trash_full'
                  : 'trash'
                : getVfsIconName(currentNode || { type: 'root' }, true)
            }
            size={16}
          />
          <input
            className="flex-1 bg-transparent outline-none"
            style={{
              fontFamily: "'Press Start 2P', monospace",
              fontSize: 7,
              color: 'var(--os-text)',
            }}
            value={addressText}
            onChange={(e) => setAddressText(e.target.value)}
            aria-label="Address bar"
          />
        </div>
        <button type="submit" className="pixel-btn" style={{ height: 22 }}>
          Go
        </button>
      </form>

      {/* Main Split Pane */}
      <div className="flex flex-1 overflow-hidden">
        {/* Folder Tree Sidebar */}
        <div
          className="overflow-auto flex-shrink-0 pixel-border-in m-1 mr-0 py-1"
          style={{ width: 175, background: 'var(--os-input-bg)' }}
        >
          {tree ? (
            <TreeNode
              node={tree}
              level={0}
              currentPath={currentPath}
              onNavigate={(p) => navigateTo(p)}
            />
          ) : (
            <div
              className="p-2"
              style={{
                fontFamily: "'Press Start 2P', monospace",
                fontSize: 7,
                color: 'var(--os-text-muted)',
              }}
            >
              {loading ? 'Loading VFS...' : 'VFS unavailable'}
            </div>
          )}
        </div>

        {/* Folder Contents */}
        <div
          className="flex-1 overflow-auto p-2 pixel-border-in m-1"
          style={{ background: 'var(--os-input-bg)', color: 'var(--os-text)' }}
          onClick={() => setSelectedId(null)}
        >
          {error && (
            <div
              className="mb-2 p-2 pixel-border-out flex items-center gap-2"
              style={{
                background: 'var(--os-surface)',
                fontFamily: "'Press Start 2P', monospace",
                fontSize: 7,
              }}
            >
              <PixelIcon name="warning" size={16} />
              <span className="flex-1">{error}</span>
              <button className="pixel-btn" onClick={handleRefresh}>
                Retry
              </button>
            </div>
          )}

          {isRecycleBin && (
            <div
              className="mb-2 px-2 py-1 pixel-border-out flex items-center justify-between gap-2"
              style={{
                background: 'var(--os-surface)',
                fontFamily: "'Press Start 2P', monospace",
                fontSize: 7,
              }}
            >
              <span>
                Recycle Bin ({trashedNodes.length} item{trashedNodes.length === 1 ? '' : 's'})
              </span>
              <span style={{ color: 'var(--os-text-muted)' }}>
                Select item to Restore or Delete
              </span>
            </div>
          )}

          {view === 'icons' ? (
            <div className="flex flex-wrap gap-2 items-start">
              {items.map((item) => {
                const isSelected = selectedId === item.id
                const iconName =
                  item.path === '/Recycle Bin'
                    ? trashedNodes.length > 0
                      ? 'trash_full'
                      : 'trash'
                    : getVfsIconName(item)
                return (
                  <div
                    key={item.id || item.path}
                    className="flex flex-col items-center gap-1 p-2 cursor-pointer select-none"
                    style={{
                      width: 82,
                      textAlign: 'center',
                      border: isSelected ? '1px dotted var(--os-border-black)' : '1px solid transparent',
                    }}
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelectedId(item.id)
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation()
                      handleOpenItem(item)
                    }}
                    title={item.originalPath || item.path}
                  >
                    <PixelIcon name={iconName} size={32} selected={isSelected} />
                    <span
                      style={{
                        fontFamily: "'Press Start 2P', monospace",
                        fontSize: 6,
                        lineHeight: 1.4,
                        wordBreak: 'break-word',
                        padding: '1px 3px',
                        background: isSelected ? 'var(--os-selection-bg)' : 'transparent',
                        color: isSelected ? 'var(--os-selection-text)' : 'var(--os-text)',
                      }}
                    >
                      {item.name}
                    </span>
                  </div>
                )
              })}
            </div>
          ) : (
            <table
              style={{
                width: '100%',
                fontFamily: "'Press Start 2P', monospace",
                fontSize: 7,
                borderCollapse: 'collapse',
              }}
            >
              <thead>
                <tr
                  style={{
                    borderBottom: '1px solid var(--os-border-dark)',
                    background: 'var(--os-surface)',
                    color: 'var(--os-text)',
                  }}
                >
                  <th style={{ textAlign: 'left', padding: '5px 8px' }}>Name</th>
                  <th style={{ textAlign: 'left', padding: '5px 8px' }}>Size</th>
                  <th style={{ textAlign: 'left', padding: '5px 8px' }}>Type</th>
                  <th style={{ textAlign: 'left', padding: '5px 8px' }}>
                    {isRecycleBin ? 'Original Path' : 'Modified'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const isSelected = selectedId === item.id
                  const iconName =
                    item.path === '/Recycle Bin'
                      ? trashedNodes.length > 0
                        ? 'trash_full'
                        : 'trash'
                      : getVfsIconName(item)
                  return (
                    <tr
                      key={item.id || item.path}
                      style={{
                        borderBottom: '1px solid var(--os-surface-alt)',
                        cursor: 'pointer',
                        background: isSelected ? 'var(--os-selection-bg)' : 'transparent',
                        color: isSelected ? 'var(--os-selection-text)' : 'var(--os-text)',
                      }}
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedId(item.id)
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation()
                        handleOpenItem(item)
                      }}
                    >
                      <td style={{ padding: '4px 8px' }}>
                        <span className="inline-flex items-center gap-2">
                          <PixelIcon name={iconName} size={16} selected={isSelected} />
                          <span>{item.name}</span>
                        </span>
                      </td>
                      <td style={{ padding: '4px 8px' }}>
                        {item.type === 'file' ? formatBytes(item.sizeBytes ?? 0) : '--'}
                      </td>
                      <td style={{ padding: '4px 8px' }}>
                        {item.type === 'file'
                          ? (item.extension ? `${item.extension.toUpperCase()} File` : 'File')
                          : item.type}
                      </td>
                      <td style={{ padding: '4px 8px' }}>
                        {isRecycleBin
                          ? item.originalPath || '--'
                          : formatVfsDate(item.updatedAt || item.createdAt)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}

          {!loading && items.length === 0 && (
            <div
              className="flex flex-col items-center justify-center gap-2 mt-10"
              style={{
                fontFamily: "'Press Start 2P', monospace",
                fontSize: 8,
                color: 'var(--os-text-muted)',
              }}
            >
              <PixelIcon name={isRecycleBin ? 'trash' : 'folder_open'} size={32} />
              <span>{isRecycleBin ? 'Recycle Bin is empty.' : 'This folder is empty.'}</span>
            </div>
          )}
        </div>
      </div>

      {/* Status Bar */}
      <div
        className="pixel-border-in mx-1 mb-1 px-2 py-1 flex items-center justify-between gap-2"
        style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7 }}
      >
        <span className="truncate">
          {items.length} object(s)
          {selectedItem
            ? ` | Selected: ${selectedItem.name}${
                selectedItem.type === 'file'
                  ? ` (${formatBytes(selectedItem.sizeBytes ?? 0)})`
                  : ''
              }`
            : ''}
        </span>
        <span className="flex items-center gap-1 flex-shrink-0" style={{ color: 'var(--os-text-muted)' }}>
          {syncing
            ? 'Syncing...'
            : lastExternalEvent
              ? `Live (${lastExternalEvent.type})`
              : 'Live VFS'}
        </span>
      </div>

      {/* Win98 Action Modal */}
      {modal && (
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.35)', zIndex: 4500 }}
          onClick={() => !busyAction && setModal(null)}
        >
          <form
            className="window-chrome flex flex-col"
            style={{ width: 320, maxWidth: '92vw' }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleModalSubmit}
          >
            <div className="title-bar" style={{ cursor: 'default' }}>
              <PixelIcon
                name={
                  modal.type === 'newFolder'
                    ? 'new_folder'
                    : modal.type === 'newFile'
                      ? 'new_file'
                      : modal.type === 'delete' || modal.type === 'emptyBin'
                        ? 'warning'
                        : 'info'
                }
                size={16}
              />
              <span className="flex-1 truncate">
                {modal.type === 'newFolder' && 'Create New Folder'}
                {modal.type === 'newFile' && 'Create New Text File'}
                {modal.type === 'rename' && 'Rename Item'}
                {modal.type === 'delete' && 'Confirm Delete'}
                {modal.type === 'emptyBin' && 'Empty Recycle Bin'}
                {modal.type === 'restorePrompt' && 'Trashed Item'}
              </span>
            </div>
            <div className="p-3 flex flex-col gap-3">
              {(modal.type === 'newFolder' ||
                modal.type === 'newFile' ||
                modal.type === 'rename') && (
                <>
                  <label style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7 }}>
                    {modal.type === 'rename'
                      ? `Rename "${modal.node?.name}" to:`
                      : `Create in ${formatDisplayAddress(currentPath)}:`}
                  </label>
                  <input
                    ref={modalInputRef}
                    className="pixel-input"
                    value={modal.value || ''}
                    onChange={(e) => setModal((m) => ({ ...m, value: e.target.value }))}
                    maxLength={120}
                  />
                </>
              )}

              {modal.type === 'delete' && (
                <div
                  className="flex items-start gap-2"
                  style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, lineHeight: 1.6 }}
                >
                  <PixelIcon name="warning" size={32} />
                  <span>
                    {isRecycleBin || modal.node?.isTrashed
                      ? `Permanently delete "${modal.node?.name}"? This cannot be undone.`
                      : `Move "${modal.node?.name}" to the Recycle Bin?`}
                  </span>
                </div>
              )}

              {modal.type === 'emptyBin' && (
                <div
                  className="flex items-start gap-2"
                  style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, lineHeight: 1.6 }}
                >
                  <PixelIcon name="warning" size={32} />
                  <span>
                    Permanently delete all {trashedNodes.length} item(s) in the Recycle Bin?
                  </span>
                </div>
              )}

              {modal.type === 'restorePrompt' && (
                <div
                  className="flex items-start gap-2"
                  style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, lineHeight: 1.6 }}
                >
                  <PixelIcon name="trash_full" size={32} />
                  <span>
                    "{modal.node?.name}" is in the Recycle Bin. Restore it to{' '}
                    {modal.node?.originalPath || '/C:'}?
                  </span>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="pixel-btn"
                  disabled={busyAction}
                  onClick={() => setModal(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="pixel-btn" disabled={busyAction}>
                  {busyAction
                    ? 'Working...'
                    : modal.type === 'restorePrompt'
                      ? 'Restore'
                      : modal.type === 'delete' || modal.type === 'emptyBin'
                        ? 'Confirm'
                        : 'OK'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
