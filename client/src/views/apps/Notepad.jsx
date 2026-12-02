// apps/Notepad.jsx — Dynamic MongoDB VFS Text Editor with Find & Replace and Socket.IO external-change alerts
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useVfsController } from '../../controllers/useVfsController'
import { useOs } from '../../controllers/OsContext'
import { PixelIcon } from '../components/PixelIcon'
import {
  normalizeVfsPath,
  getVfsIconName,
  IMAGE_EXTENSIONS,
  getExtension,
  flattenVfsTree,
} from '../../models/vfsModel'

const WELCOME_TEXT = `Welcome to PixelOS 98 Notepad!
================================
This editor is connected to the live MongoDB Virtual File System.

Features:
- Open & save files directly to /C: Drive (Ctrl+S)
- Find & Replace bar (Ctrl+F)
- Insert Time/Date (F5)
- Real-time Socket.IO external edit alerts
`

function buildVfsFolderOptions(tree) {
  if (!tree) return [{ path: '/C:/Documents', label: '/C:/Documents' }]
  const all = flattenVfsTree(tree, [])
  return all
    .filter(
      (n) =>
        (n.type === 'drive' || n.type === 'folder') &&
        n.path !== '/Recycle Bin' &&
        !n.isTrashed
    )
    .map((n) => ({
      path: n.path,
      label: n.path === '/C:' ? '/C: Drive' : n.path === '/D:' ? '/D: Downloads' : n.path,
    }))
}

export default function Notepad({ launchProps, onUpdateTitle }) {
  const {
    tree,
    lastExternalEvent,
    refreshTree,
    getNode,
    resolvePath,
    saveFile,
    saveFileAtPath,
  } = useVfsController({ autoLoad: true })

  const { playSfx, pushToast } = useOs()

  const [text, setText] = useState(WELCOME_TEXT)
  const [savedText, setSavedText] = useState(WELCOME_TEXT)
  const [activeFile, setActiveFile] = useState(null) // { id, name, path, mimeType }
  const [loadingFile, setLoadingFile] = useState(false)
  const [saving, setSaving] = useState(false)

  const [wordWrap, setWordWrap] = useState(true)
  const [fontSize, setFontSize] = useState(18)
  const [showStatusBar, setShowStatusBar] = useState(true)
  const [menuOpen, setMenuOpen] = useState(null)

  // Find & Replace bar
  const [findOpen, setFindOpen] = useState(false)
  const [findQuery, setFindQuery] = useState('')
  const [replaceQuery, setReplaceQuery] = useState('')
  const [matchCase, setMatchCase] = useState(false)

  // Modals: 'open' | 'saveAs' | 'confirmDiscard'
  const [modal, setModal] = useState(null)
  const [pickerPath, setPickerPath] = useState('/C:/Documents')
  const [pickerSelected, setPickerSelected] = useState(null)
  const [saveFolder, setSaveFolder] = useState('/C:/Documents')
  const [saveFileName, setSaveFileName] = useState('Untitled.txt')
  const [pendingAction, setPendingAction] = useState(null)

  // External Socket.IO change notice
  const [externalNotice, setExternalNotice] = useState(null) // { type: 'updated' | 'deleted', latest? }

  const textareaRef = useRef(null)
  const lastLaunchSigRef = useRef(null)
  const lastSelfSaveAtRef = useRef(0)
  const activeFileRef = useRef(activeFile)
  activeFileRef.current = activeFile

  const isDirty = text !== savedText

  // Update window title whenever filename or dirty state changes
  useEffect(() => {
    if (typeof onUpdateTitle !== 'function') return
    const name = activeFile?.name || 'Untitled'
    onUpdateTitle(`${isDirty ? '*' : ''}${name} - Notepad`)
  }, [activeFile?.name, isDirty, onUpdateTitle])

  const loadVfsFile = useCallback(
    async ({ nodeId, path }) => {
      setLoadingFile(true)
      setExternalNotice(null)
      try {
        let node = null
        if (nodeId) {
          node = await getNode(nodeId)
        } else if (path) {
          node = await resolvePath(path)
        }
        if (!node || node.type !== 'file') {
          throw new Error('Selected VFS item is not a file')
        }
        const ext = (node.extension || getExtension(node.name)).toLowerCase()
        if (IMAGE_EXTENSIONS.has(ext) || String(node.mimeType || '').startsWith('image/')) {
          pushToast({
            title: 'Notepad',
            message: `${node.name} is an image file. Open it in MS Paint to view/edit pixels.`,
            type: 'warning',
            iconName: 'warning',
          })
        }
        const content = node.content ?? ''
        setActiveFile({
          id: node.id || node._id,
          name: node.name,
          path: node.path,
          mimeType: node.mimeType,
        })
        setText(content)
        setSavedText(content)
        setSaveFileName(node.name)
        const parentDir = node.path.slice(0, node.path.lastIndexOf('/')) || '/C:'
        setSaveFolder(parentDir)
      } catch (err) {
        playSfx('error')
        pushToast({
          title: 'Open Failed',
          message: err?.message || 'Could not load file from VFS.',
          type: 'error',
          iconName: 'error',
        })
      } finally {
        setLoadingFile(false)
      }
    },
    [getNode, resolvePath, playSfx, pushToast]
  )

  // Load file from launchProps on mount or when launchProps changes
  useEffect(() => {
    const reqId = launchProps?.nodeId || launchProps?.fileId
    const reqPath = launchProps?.path || launchProps?.filePath
    if (!reqId && !reqPath) return
    const sig = `${reqId || ''}:${reqPath || ''}`
    if (lastLaunchSigRef.current === sig) return
    lastLaunchSigRef.current = sig
    loadVfsFile({ nodeId: reqId, path: reqPath })
  }, [launchProps, loadVfsFile])

  // Watch external Socket.IO VFS events for the currently open file
  useEffect(() => {
    const current = activeFileRef.current
    if (!current || !lastExternalEvent) return
    if (Date.now() - lastSelfSaveAtRef.current < 2000) return

    const payload = lastExternalEvent.payload || {}
    const payloadNode = payload.node || payload
    const eventId = payloadNode?._id || payloadNode?.id || payload?.id
    const eventPath = payloadNode?.path || payload?.path

    const matchesFile =
      (eventId && String(eventId) === String(current.id)) ||
      (eventPath && eventPath === current.path) ||
      lastExternalEvent.type === 'tree_sync'

    if (!matchesFile) return

    if (
      lastExternalEvent.type === 'deleted' &&
      ((eventId && String(eventId) === String(current.id)) || eventPath === current.path)
    ) {
      setExternalNotice({ type: 'deleted' })
      return
    }

    let cancelled = false
    getNode(current.id)
      .then((latest) => {
        if (cancelled) return
        if (!latest || latest.isTrashed) {
          setExternalNotice({ type: 'deleted' })
          return
        }
        const serverContent = latest.content ?? ''
        if (serverContent !== savedText || latest.name !== current.name) {
          setExternalNotice({ type: 'updated', latest })
        }
      })
      .catch(() => {
        if (!cancelled && lastExternalEvent.type === 'deleted') {
          setExternalNotice({ type: 'deleted' })
        }
      })

    return () => {
      cancelled = true
    }
  }, [lastExternalEvent, getNode, savedText])

  const folderOptions = useMemo(() => buildVfsFolderOptions(tree), [tree])

  const pickerNode = useMemo(() => {
    if (!tree) return null
    const stack = [tree]
    while (stack.length > 0) {
      const curr = stack.shift()
      if (curr.path === pickerPath) return curr
      if (Array.isArray(curr.children)) stack.push(...curr.children)
    }
    return tree
  }, [tree, pickerPath])

  const pickerItems = useMemo(() => {
    if (!pickerNode) return []
    return (pickerNode.children || []).filter(
      (n) => n.path !== '/Recycle Bin' && !n.isTrashed
    )
  }, [pickerNode])

  const handleNewDocument = useCallback(() => {
    setMenuOpen(null)
    if (isDirty) {
      setPendingAction(() => () => {
        setActiveFile(null)
        setText('')
        setSavedText('')
        setExternalNotice(null)
        lastLaunchSigRef.current = null
      })
      setModal('confirmDiscard')
      return
    }
    setActiveFile(null)
    setText('')
    setSavedText('')
    setExternalNotice(null)
    lastLaunchSigRef.current = null
  }, [isDirty])

  const openSaveAsModal = useCallback(() => {
    setMenuOpen(null)
    setSaveFileName(activeFile?.name || 'Untitled.txt')
    if (activeFile?.path) {
      const parent = activeFile.path.slice(0, activeFile.path.lastIndexOf('/')) || '/C:'
      setSaveFolder(parent)
    }
    setModal('saveAs')
  }, [activeFile])

  const handleSave = useCallback(async () => {
    setMenuOpen(null)
    if (!activeFile?.id) {
      openSaveAsModal()
      return
    }
    setSaving(true)
    lastSelfSaveAtRef.current = Date.now()
    try {
      const updated = await saveFile(activeFile.id, { content: text })
      lastSelfSaveAtRef.current = Date.now()
      setSavedText(text)
      setExternalNotice(null)
      if (updated) {
        setActiveFile((prev) => ({
          ...prev,
          name: updated.name || prev?.name,
          path: updated.path || prev?.path,
        }))
      }
      playSfx('click')
      pushToast({
        title: 'Notepad',
        message: `Saved ${activeFile.name} to VFS.`,
        iconName: 'save',
      })
    } catch (err) {
      playSfx('error')
      pushToast({
        title: 'Save Failed',
        message: err?.message || 'Could not save file to VFS.',
        type: 'error',
        iconName: 'error',
      })
    } finally {
      setSaving(false)
    }
  }, [activeFile, text, saveFile, openSaveAsModal, playSfx, pushToast])

  const handleSaveAsSubmit = async (e) => {
    e.preventDefault()
    const cleanName = saveFileName.trim()
    if (!cleanName) {
      playSfx('error')
      return
    }
    const targetPath = normalizeVfsPath(
      saveFolder === '/' ? `/C:/${cleanName}` : `${saveFolder}/${cleanName}`
    )
    setSaving(true)
    lastSelfSaveAtRef.current = Date.now()
    try {
      const saved = await saveFileAtPath(targetPath, text, { overwrite: true })
      lastSelfSaveAtRef.current = Date.now()
      setActiveFile({
        id: saved.id || saved._id,
        name: saved.name,
        path: saved.path,
        mimeType: saved.mimeType,
      })
      setSavedText(text)
      setExternalNotice(null)
      setModal(null)
      playSfx('notify')
      pushToast({
        title: 'Notepad',
        message: `Saved as ${saved.path}`,
        iconName: 'save',
      })
    } catch (err) {
      playSfx('error')
      pushToast({
        title: 'Save As Failed',
        message: err?.message || 'Could not save file.',
        type: 'error',
        iconName: 'error',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDownloadTxt = () => {
    setMenuOpen(null)
    const rawName = activeFile?.name || 'notepad.txt'
    const downloadName = rawName.includes('.') ? rawName : `${rawName}.txt`
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = downloadName
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    playSfx('click')
  }

  const handleCopyAll = async () => {
    setMenuOpen(null)
    try {
      await navigator.clipboard?.writeText(text)
      playSfx('click')
      pushToast({
        title: 'Notepad',
        message: 'Copied document text to clipboard.',
        iconName: 'check',
      })
    } catch {
      playSfx('error')
    }
  }

  const handleInsertTimeDate = useCallback(() => {
    setMenuOpen(null)
    const stamp = `${new Date().toLocaleTimeString()} ${new Date().toLocaleDateString()}`
    const el = textareaRef.current
    if (!el) {
      setText((prev) => `${prev}${stamp}`)
      return
    }
    const start = el.selectionStart ?? text.length
    const end = el.selectionEnd ?? text.length
    const next = `${text.slice(0, start)}${stamp}${text.slice(end)}`
    setText(next)
    window.requestAnimationFrame(() => {
      el.focus()
      const pos = start + stamp.length
      el.setSelectionRange(pos, pos)
    })
  }, [text])

  // Find & Replace actions
  const handleFindNext = () => {
    if (!findQuery) return
    const el = textareaRef.current
    const haystack = matchCase ? text : text.toLowerCase()
    const needle = matchCase ? findQuery : findQuery.toLowerCase()
    const fromIdx = el ? el.selectionEnd : 0
    let idx = haystack.indexOf(needle, fromIdx)
    if (idx === -1 && fromIdx > 0) {
      idx = haystack.indexOf(needle, 0)
    }
    if (idx === -1) {
      playSfx('error')
      pushToast({
        title: 'Find',
        message: `Cannot find "${findQuery}".`,
        iconName: 'search',
      })
      return
    }
    if (el) {
      el.focus()
      el.setSelectionRange(idx, idx + findQuery.length)
    }
  }

  const handleReplaceOne = () => {
    if (!findQuery) return
    const el = textareaRef.current
    const start = el?.selectionStart ?? 0
    const end = el?.selectionEnd ?? 0
    const selected = text.slice(start, end)
    const matchesSelected = matchCase
      ? selected === findQuery
      : selected.toLowerCase() === findQuery.toLowerCase()

    if (matchesSelected) {
      const next = `${text.slice(0, start)}${replaceQuery}${text.slice(end)}`
      setText(next)
      window.requestAnimationFrame(() => {
        if (el) {
          el.focus()
          el.setSelectionRange(start, start + replaceQuery.length)
        }
      })
    } else {
      handleFindNext()
    }
  }

  const handleReplaceAll = () => {
    if (!findQuery) return
    const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const regex = new RegExp(escaped, matchCase ? 'g' : 'gi')
    const matches = text.match(regex)
    if (!matches || matches.length === 0) {
      playSfx('error')
      pushToast({
        title: 'Replace All',
        message: `No matches found for "${findQuery}".`,
        iconName: 'search',
      })
      return
    }
    setText(text.replace(regex, replaceQuery))
    playSfx('click')
    pushToast({
      title: 'Replace All',
      message: `Replaced ${matches.length} occurrence(s).`,
      iconName: 'check',
    })
  }

  const handleEditorKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault()
      handleSave()
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault()
      setFindOpen(true)
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'h') {
      e.preventDefault()
      setFindOpen(true)
    } else if (e.key === 'F5') {
      e.preventDefault()
      handleInsertTimeDate()
    }
  }

  const wordCount = text.trim().split(/\s+/).filter(Boolean).length
  const charCount = text.length
  const lines = text.split('\n').length

  return (
    <div
      className="flex flex-col h-full relative"
      style={{ background: 'var(--os-surface)', color: 'var(--os-text)' }}
      onKeyDown={handleEditorKeyDown}
    >
      {/* Menu Bar */}
      <div className="menu-bar relative" style={{ zIndex: 4001 }}>
        {['File', 'Edit', 'Format', 'View', 'Help'].map((m) => (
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
            <div className="dropdown-item" onClick={handleNewDocument}>
              <PixelIcon name="new_file" size={16} /> New
            </div>
            <div
              className="dropdown-item"
              onClick={() => {
                setMenuOpen(null)
                refreshTree({ silent: true })
                setPickerSelected(null)
                setModal('open')
              }}
            >
              <PixelIcon name="folder_open" size={16} /> Open from VFS...
            </div>
            <div className="dropdown-divider" />
            <div
              className={`dropdown-item ${saving ? 'disabled' : ''}`}
              onClick={() => !saving && handleSave()}
            >
              <PixelIcon name="save" size={16} /> Save (Ctrl+S)
            </div>
            <div className="dropdown-item" onClick={openSaveAsModal}>
              <PixelIcon name="save" size={16} /> Save As...
            </div>
            <div className="dropdown-divider" />
            <div className="dropdown-item" onClick={handleDownloadTxt}>
              <PixelIcon name="file_text" size={16} /> Download .txt
            </div>
          </div>
        )}

        {menuOpen === 'Edit' && (
          <div className="dropdown-menu" style={{ top: '100%', left: 42 }}>
            <div
              className="dropdown-item"
              onClick={() => {
                setFindOpen(true)
                setMenuOpen(null)
              }}
            >
              <PixelIcon name="search" size={16} /> Find &amp; Replace (Ctrl+F)
            </div>
            <div className="dropdown-item" onClick={handleInsertTimeDate}>
              Insert Time/Date (F5)
            </div>
            <div className="dropdown-divider" />
            <div className="dropdown-item" onClick={handleCopyAll}>
              Copy All
            </div>
            <div
              className="dropdown-item"
              onClick={() => {
                setText('')
                setMenuOpen(null)
              }}
            >
              Clear All
            </div>
          </div>
        )}

        {menuOpen === 'Format' && (
          <div className="dropdown-menu" style={{ top: '100%', left: 82 }}>
            <div
              className="dropdown-item"
              onClick={() => {
                setWordWrap((w) => !w)
                setMenuOpen(null)
              }}
            >
              <span>{wordWrap ? '✓' : ' '}</span> Word Wrap
            </div>
            <div className="dropdown-divider" />
            <div
              className="dropdown-item"
              onClick={() => {
                setFontSize((s) => Math.min(32, s + 2))
                setMenuOpen(null)
              }}
            >
              Increase Font Size (+)
            </div>
            <div
              className="dropdown-item"
              onClick={() => {
                setFontSize((s) => Math.max(10, s - 2))
                setMenuOpen(null)
              }}
            >
              Decrease Font Size (-)
            </div>
            <div
              className="dropdown-item"
              onClick={() => {
                setFontSize(18)
                setMenuOpen(null)
              }}
            >
              Reset Font Size
            </div>
          </div>
        )}

        {menuOpen === 'View' && (
          <div className="dropdown-menu" style={{ top: '100%', left: 136 }}>
            <div
              className="dropdown-item"
              onClick={() => {
                setShowStatusBar((s) => !s)
                setMenuOpen(null)
              }}
            >
              <span>{showStatusBar ? '✓' : ' '}</span> Status Bar
            </div>
          </div>
        )}

        {menuOpen === 'Help' && (
          <div className="dropdown-menu" style={{ top: '100%', left: 176 }}>
            <div
              className="dropdown-item"
              onClick={() => {
                setMenuOpen(null)
                pushToast({
                  title: 'Notepad Shortcuts',
                  message: 'Ctrl+S Save to VFS | Ctrl+F Find & Replace | F5 Insert Time/Date',
                  iconName: 'info',
                })
              }}
            >
              <PixelIcon name="info" size={16} /> Keyboard Shortcuts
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

      {/* Find & Replace Bar */}
      {findOpen && (
        <div
          className="flex flex-wrap items-center gap-1 px-2 py-1"
          style={{
            background: 'var(--os-surface)',
            borderBottom: '1px solid var(--os-border-dark)',
          }}
        >
          <PixelIcon name="search" size={16} />
          <input
            className="pixel-input"
            style={{ width: 130 }}
            placeholder="Find..."
            value={findQuery}
            onChange={(e) => setFindQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleFindNext()}
            autoFocus
          />
          <input
            className="pixel-input"
            style={{ width: 130 }}
            placeholder="Replace..."
            value={replaceQuery}
            onChange={(e) => setReplaceQuery(e.target.value)}
          />
          <label
            className="flex items-center gap-1 cursor-pointer px-1"
            style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 6 }}
          >
            <input
              type="checkbox"
              checked={matchCase}
              onChange={(e) => setMatchCase(e.target.checked)}
            />
            Case
          </label>
          <button type="button" className="pixel-btn" onClick={handleFindNext}>
            Find Next
          </button>
          <button type="button" className="pixel-btn" onClick={handleReplaceOne}>
            Replace
          </button>
          <button type="button" className="pixel-btn" onClick={handleReplaceAll}>
            All
          </button>
          <button
            type="button"
            className="pixel-btn ml-auto"
            onClick={() => setFindOpen(false)}
            title="Close Find Bar"
          >
            ✕
          </button>
        </div>
      )}

      {/* Subtle Non-Destructive External Change Banner */}
      {externalNotice && (
        <div
          className="mx-1 mt-1 px-2 py-1 pixel-border-out flex items-center justify-between gap-2"
          style={{
            background: '#fff3cd',
            color: '#000000',
            fontFamily: "'Press Start 2P', monospace",
            fontSize: 6,
          }}
        >
          <span className="flex items-center gap-2 truncate">
            <PixelIcon name="warning" size={16} />
            {externalNotice.type === 'deleted'
              ? `"${activeFile?.name}" was deleted or moved to Recycle Bin externally.`
              : `"${externalNotice.latest?.name || activeFile?.name}" was modified externally via Socket.IO.`}
          </span>
          <div className="flex items-center gap-1 flex-shrink-0">
            {externalNotice.type === 'updated' && externalNotice.latest && (
              <button
                type="button"
                className="pixel-btn"
                onClick={() => {
                  const latest = externalNotice.latest
                  const nextContent = latest.content ?? ''
                  setActiveFile({
                    id: latest.id || latest._id,
                    name: latest.name,
                    path: latest.path,
                    mimeType: latest.mimeType,
                  })
                  setText(nextContent)
                  setSavedText(nextContent)
                  setExternalNotice(null)
                  playSfx('click')
                }}
              >
                Reload
              </button>
            )}
            {externalNotice.type === 'deleted' && (
              <button
                type="button"
                className="pixel-btn"
                onClick={() => {
                  setExternalNotice(null)
                  openSaveAsModal()
                }}
              >
                Save As...
              </button>
            )}
            <button
              type="button"
              className="pixel-btn"
              onClick={() => setExternalNotice(null)}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Text Area */}
      <textarea
        ref={textareaRef}
        className="flex-1 resize-none outline-none p-2 pixel-border-in m-1"
        style={{
          background: 'var(--os-input-bg)',
          color: 'var(--os-text)',
          fontFamily: "'VT323', monospace",
          fontSize,
          whiteSpace: wordWrap ? 'pre-wrap' : 'pre',
          overflowX: wordWrap ? 'hidden' : 'auto',
          lineHeight: 1.4,
        }}
        value={loadingFile ? 'Loading file from VFS...' : text}
        onChange={(e) => setText(e.target.value)}
        readOnly={loadingFile}
        spellCheck={false}
      />

      {/* Status Bar */}
      {showStatusBar && (
        <div
          className="pixel-border-in mx-1 mb-1 px-2 py-1 flex items-center justify-between gap-2"
          style={{
            background: 'var(--os-surface)',
            fontFamily: "'Press Start 2P', monospace",
            fontSize: 7,
          }}
        >
          <div className="flex items-center gap-2 truncate">
            <PixelIcon name="notepad" size={16} />
            <span className="truncate">
              {activeFile?.path || 'Unsaved'}
              {isDirty ? ' *' : ''}
            </span>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <span>Ln {lines}</span>
            <span>Words: {wordCount}</span>
            <span>Chars: {charCount}</span>
            <span>{saving ? 'Saving...' : isDirty ? 'Modified' : 'Saved'}</span>
          </div>
        </div>
      )}

      {/* VFS Open Picker Modal */}
      {modal === 'open' && (
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.35)', zIndex: 4500 }}
          onClick={() => setModal(null)}
        >
          <div
            className="window-chrome flex flex-col"
            style={{ width: 380, maxWidth: '94vw', maxHeight: '85%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="title-bar" style={{ cursor: 'default' }}>
              <PixelIcon name="folder_open" size={16} />
              <span className="flex-1 truncate">Open from VFS</span>
              <button
                type="button"
                className="title-bar-btn"
                onClick={() => setModal(null)}
              >
                ✕
              </button>
            </div>
            <div className="p-2 flex flex-col gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="pixel-btn"
                  disabled={pickerPath === '/'}
                  onClick={() => {
                    const idx = pickerPath.lastIndexOf('/')
                    setPickerPath(idx <= 0 ? '/' : pickerPath.slice(0, idx))
                    setPickerSelected(null)
                  }}
                >
                  <PixelIcon name="up" size={16} />
                </button>
                <div
                  className="flex-1 pixel-border-in px-2 py-1 truncate"
                  style={{
                    background: 'var(--os-input-bg)',
                    fontFamily: "'Press Start 2P', monospace",
                    fontSize: 7,
                  }}
                >
                  {pickerPath}
                </div>
              </div>

              <div
                className="pixel-border-in overflow-auto p-1"
                style={{ height: 180, background: 'var(--os-input-bg)' }}
              >
                {pickerItems.map((item) => {
                  const isSel = pickerSelected?.id === item.id
                  return (
                    <div
                      key={item.id || item.path}
                      className="flex items-center gap-2 px-2 py-1 cursor-pointer select-none"
                      style={{
                        background: isSel ? 'var(--os-selection-bg)' : 'transparent',
                        color: isSel ? 'var(--os-selection-text)' : 'var(--os-text)',
                        fontFamily: "'Press Start 2P', monospace",
                        fontSize: 7,
                      }}
                      onClick={() => setPickerSelected(item)}
                      onDoubleClick={() => {
                        if (item.type !== 'file') {
                          setPickerPath(item.path)
                          setPickerSelected(null)
                        } else {
                          setModal(null)
                          loadVfsFile({ nodeId: item.id, path: item.path })
                        }
                      }}
                    >
                      <PixelIcon name={getVfsIconName(item)} size={16} selected={isSel} />
                      <span className="truncate">{item.name}</span>
                    </div>
                  )
                })}
                {pickerItems.length === 0 && (
                  <div
                    className="p-4 text-center"
                    style={{
                      fontFamily: "'Press Start 2P', monospace",
                      fontSize: 7,
                      color: 'var(--os-text-muted)',
                    }}
                  >
                    Empty folder
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button type="button" className="pixel-btn" onClick={() => setModal(null)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="pixel-btn"
                  disabled={!pickerSelected}
                  onClick={() => {
                    if (!pickerSelected) return
                    if (pickerSelected.type !== 'file') {
                      setPickerPath(pickerSelected.path)
                      setPickerSelected(null)
                    } else {
                      setModal(null)
                      loadVfsFile({ nodeId: pickerSelected.id, path: pickerSelected.path })
                    }
                  }}
                >
                  Open
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Save As Modal */}
      {modal === 'saveAs' && (
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.35)', zIndex: 4500 }}
          onClick={() => !saving && setModal(null)}
        >
          <form
            className="window-chrome flex flex-col"
            style={{ width: 340, maxWidth: '94vw' }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveAsSubmit}
          >
            <div className="title-bar" style={{ cursor: 'default' }}>
              <PixelIcon name="save" size={16} />
              <span className="flex-1 truncate">Save As (MongoDB VFS)</span>
            </div>
            <div className="p-3 flex flex-col gap-2">
              <label style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7 }}>
                Save in folder:
              </label>
              <select
                className="pixel-select"
                value={saveFolder}
                onChange={(e) => setSaveFolder(e.target.value)}
              >
                {folderOptions.map((opt) => (
                  <option key={opt.path} value={opt.path}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <label
                className="mt-1"
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7 }}
              >
                File name:
              </label>
              <input
                className="pixel-input"
                value={saveFileName}
                onChange={(e) => setSaveFileName(e.target.value)}
                autoFocus
                maxLength={120}
              />

              <div className="flex justify-end gap-2 mt-2">
                <button
                  type="button"
                  className="pixel-btn"
                  disabled={saving}
                  onClick={() => setModal(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="pixel-btn" disabled={saving}>
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Unsaved Changes Confirm Modal */}
      {modal === 'confirmDiscard' && (
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.35)', zIndex: 4500 }}
          onClick={() => setModal(null)}
        >
          <div
            className="window-chrome flex flex-col"
            style={{ width: 310, maxWidth: '92vw' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="title-bar" style={{ cursor: 'default' }}>
              <PixelIcon name="warning" size={16} />
              <span className="flex-1 truncate">Unsaved Changes</span>
            </div>
            <div className="p-3 flex flex-col gap-3">
              <div
                className="flex items-start gap-2"
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, lineHeight: 1.6 }}
              >
                <PixelIcon name="warning" size={32} />
                <span>Discard unsaved changes to "{activeFile?.name || 'Untitled'}"?</span>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" className="pixel-btn" onClick={() => setModal(null)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="pixel-btn"
                  onClick={() => {
                    const fn = pendingAction
                    setPendingAction(null)
                    setModal(null)
                    fn?.()
                  }}
                >
                  Discard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
