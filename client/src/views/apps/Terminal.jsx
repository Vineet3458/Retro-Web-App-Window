// apps/Terminal.jsx — Live MongoDB VFS Shell + MERN Telemetry Terminal
import React, { useState, useRef, useEffect, useCallback } from 'react'
import { useVfsController } from '../../controllers/useVfsController'
import { useOs } from '../../controllers/OsContext'
import { APPS } from '../../constants/apps'
import { systemApi } from '../../services/systemApi'
import { scoresApi } from '../../services/scoresApi'
import { PixelIcon } from '../components/PixelIcon'
import {
  normalizeVfsPath,
  findNodeInTree,
  getTargetAppForNode,
  formatBytes,
} from '../../models/vfsModel'

const COMMAND_LIST = [
  'help',
  'ls',
  'dir',
  'cd',
  'pwd',
  'tree',
  'cat',
  'mkdir',
  'touch',
  'echo',
  'rm',
  'open',
  'skills',
  'projects',
  'contact',
  'scores',
  'logs',
  'dmesg',
  'sysinfo',
  'neofetch',
  'who',
  'visitors',
  'about',
  'whoami',
  'date',
  'joke',
  'matrix',
  'sudo',
  'clear',
]

const APP_ALIASES = {
  portfolio: APPS.PORTFOLIO,
  explorer: APPS.FILE_EXPLORER,
  file_explorer: APPS.FILE_EXPLORER,
  files: APPS.FILE_EXPLORER,
  notepad: APPS.NOTEPAD,
  paint: APPS.PAINT,
  terminal: APPS.TERMINAL,
  minesweeper: APPS.MINESWEEPER,
  mediaplayer: APPS.MEDIA_PLAYER,
  media_player: APPS.MEDIA_PLAYER,
  music: APPS.MEDIA_PLAYER,
  calculator: APPS.CALCULATOR,
  calc: APPS.CALCULATOR,
  settings: APPS.SETTINGS,
  about: APPS.ABOUT,
}

const JOKES = [
  'Why do programmers prefer dark mode?\n  Because light attracts bugs.',
  "Why do Java developers wear glasses?\n  Because they don't C#.",
  "A SQL query walks into a bar, walks up to two tables...\n  'Can I JOIN you?'",
  'Why did the developer go broke?\n  They used up all their cache.',
  "Debugging: removing the extra 'l' from 'lol'.",
]

function tokenizeCommand(raw) {
  const tokens = []
  let current = ''
  let quote = null
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i]
    if (quote) {
      if (ch === quote) {
        quote = null
      } else {
        current += ch
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch
    } else if (/\s/.test(ch)) {
      if (current) {
        tokens.push(current)
        current = ''
      }
    } else {
      current += ch
    }
  }
  if (current) tokens.push(current)
  return tokens
}

function resolveRelativePath(input, cwd = '/C:') {
  if (!input) return normalizeVfsPath(cwd)
  let raw = String(input).trim().replace(/\\/g, '/')
  if (raw === '~' || raw.startsWith('~/')) {
    raw = `/C:/Documents${raw.slice(1)}`
  }
  if (/^[A-Za-z]:($|\/)/.test(raw)) {
    raw = `/${raw}`
  }
  const isAbs = raw.startsWith('/')
  const combined = isAbs ? raw : `${cwd === '/' ? '' : cwd}/${raw}`
  const segments = []
  for (const seg of combined.split('/')) {
    if (!seg || seg === '.') continue
    if (seg === '..') segments.pop()
    else segments.push(seg)
  }
  if (segments.length === 0) return '/'
  if (/^[A-Za-z]:$/.test(segments[0])) {
    segments[0] = segments[0].toUpperCase()
  }
  return `/${segments.join('/')}`
}

function buildAsciiTree(node, prefix = '', isLast = true, isRoot = true) {
  const lines = []
  if (isRoot) {
    lines.push(node.path === '/' ? '/ (My Computer)' : node.path)
  } else {
    const branch = isLast ? '└── ' : '├── '
    const suffix = node.type === 'file' ? '' : '/'
    lines.push(`${prefix}${branch}${node.name}${suffix}`)
  }
  const kids = node.children || []
  const nextPrefix = isRoot ? '' : `${prefix}${isLast ? '    ' : '│   '}`
  kids.forEach((child, idx) => {
    lines.push(...buildAsciiTree(child, nextPrefix, idx === kids.length - 1, false))
  })
  return lines
}

function formatPortfolioOutput(cmd, portfolio) {
  if (cmd === 'skills') {
    const lines = (portfolio?.skills || []).map(
      (cat) =>
        `  ${String(cat.category || '').padEnd(10)}: ${(cat.items || [])
          .map((i) => `${i.name} (${i.level}%)`)
          .join(', ')}`
    )
    return lines.join('\n') || '  No skills found.'
  }
  if (cmd === 'projects') {
    const lines = (portfolio?.projects || []).map(
      (p) =>
        `  [${p.status || 'Live'}] ${String(p.title || '').padEnd(16)} (${p.year || '2025'}) — ${(p.tech || []).join(', ')}`
    )
    return lines.join('\n') || '  No projects found.'
  }
  if (cmd === 'contact') {
    const links = portfolio?.owner?.links || {}
    return [
      `  Name:     ${portfolio?.owner?.name || 'John Doe'}`,
      `  Email:    ${links.email || 'john.doe@example.com'}`,
      `  GitHub:   ${links.github || 'github.com/johndoe'}`,
      `  LinkedIn: ${links.linkedin || 'linkedin.com/in/johndoe'}`,
      `  Website:  ${links.website || 'johndoe.dev'}`,
    ].join('\n')
  }
  return ''
}

export default function Terminal({ launchProps, onOpenApp }) {
  const {
    tree,
    nodeCount,
    refreshTree,
    resolvePath,
    createFolder,
    createFile,
    saveFileAtPath,
    deleteNode,
  } = useVfsController({ autoLoad: true })

  const {
    portfolio,
    telemetry,
    systemLogs,
    socketStatus,
    onlineCount,
    activeSockets,
    openApp: contextOpenApp,
    playSfx,
    refreshLogs,
    refreshTelemetry,
  } = useOs()

  const launchApp = onOpenApp || contextOpenApp

  const [cwd, setCwd] = useState(() =>
    normalizeVfsPath(launchProps?.cwd || '/C:')
  )
  const [history, setHistory] = useState([
    {
      type: 'output',
      text: [
        '  PixelOS 98 Command Prompt — MERN + Live MongoDB VFS Shell',
        `  Kernel: Express + Socket.IO | DB: ${telemetry?.dbMode || 'connecting'}`,
        "  Type 'help' to list commands, 'Tab' to autocomplete.",
      ].join('\n'),
    },
  ])
  const [input, setInput] = useState('')
  const [cmdHistory, setCmdHistory] = useState([])
  const [cmdIdx, setCmdIdx] = useState(-1)
  const [running, setRunning] = useState(false)

  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [history])

  const appendLines = useCallback((entries) => {
    setHistory((prev) => [...prev, ...entries])
  }, [])

  const runOfflineFallback = useCallback(
    async (cmd, rawCmd, args, currentCwd) => {
      if (cmd === 'help') {
        return {
          cwd: currentCwd,
          output: [
            'PixelOS 98 Shell Commands (MERN + Live VFS):',
            '  help                 show available commands',
            '  ls [path]            list VFS directory contents',
            '  cd <path>            change working directory',
            '  pwd                  print current directory',
            '  tree [path]          display VFS folder hierarchy',
            '  cat <file>           display file contents from VFS',
            '  mkdir <folder>       create a folder in VFS',
            '  touch <file>         create an empty file in VFS',
            '  echo <text> [> file] print text or write to VFS file',
            '  rm [-f] <target>     trash (or -f delete) VFS node',
            '  open <app|file>      launch OS app or open VFS file',
            '  neofetch / sysinfo   live MERN telemetry & system info',
            '  who / visitors       live Socket.IO online visitors',
            '  skills / projects / contact   live portfolio data',
            '  scores [difficulty]  Minesweeper Top 10 leaderboard',
            '  logs / dmesg         recent system events',
            '  sudo hire me         interactive recruiter override',
            '  about / date / whoami / joke / matrix / clear',
          ].join('\n'),
        }
      }

      if (cmd === 'pwd') return { cwd: currentCwd, output: `  ${currentCwd}` }
      if (cmd === 'whoami') return { cwd: currentCwd, output: '  pixeluser' }
      if (cmd === 'date') return { cwd: currentCwd, output: `  ${new Date().toString()}` }

      if (cmd === 'about') {
        return {
          cwd: currentCwd,
          output: [
            '  PixelOS 98 — MERN + MVC Edition v2.0.0',
            `  DB Mode: ${telemetry?.dbMode || 'offline'} | Socket: ${socketStatus}`,
          ].join('\n'),
        }
      }

      if (cmd === 'joke') {
        return {
          cwd: currentCwd,
          output: `  ${JOKES[Math.floor(Math.random() * JOKES.length)]}`,
        }
      }

      if (cmd === 'matrix') {
        return {
          cwd: currentCwd,
          output: [
            '  Wake up, Neo...',
            '  The Matrix has you...',
            '  Follow the white rabbit.',
            '',
            '  [Initiating red pill sequence...]',
            '  ████████████████████████████ 100%',
            '',
            '  Welcome to the real world.',
          ].join('\n'),
        }
      }

      if (cmd === 'skills' || cmd === 'projects' || cmd === 'contact') {
        return {
          cwd: currentCwd,
          output: formatPortfolioOutput(cmd, portfolio),
        }
      }

      if (cmd === 'scores') {
        const diff = ['beginner', 'intermediate', 'expert'].includes(args[0]?.toLowerCase())
          ? args[0].toLowerCase()
          : undefined
        const res = await scoresApi.getScores({ difficulty: diff, limit: 10 })
        const scores = Array.isArray(res) ? res : res?.scores || []
        if (scores.length === 0) {
          return { cwd: currentCwd, output: '  No Minesweeper scores recorded yet.' }
        }
        return {
          cwd: currentCwd,
          output: [
            `Minesweeper Leaderboard (${diff || 'all'}):`,
            ...scores.map(
              (s, idx) =>
                `  #${String(idx + 1).padEnd(2)} ${String(s.playerName || '').padEnd(14)} ${String(
                  s.timeSeconds
                ).padStart(3)}s  [${s.difficulty}]`
            ),
          ].join('\n'),
        }
      }

      if (cmd === 'logs' || cmd === 'dmesg') {
        const list = (await refreshLogs?.(15)) || systemLogs || []
        const lines = list.map(
          (ev) =>
            `  [${new Date(ev.createdAt || Date.now()).toLocaleTimeString()}] ${String(
              ev.type || 'EVENT'
            ).padEnd(15)} ${ev.message || ''}`
        )
        return { cwd: currentCwd, output: lines.join('\n') || '  No events logged.' }
      }

      if (cmd === 'who' || cmd === 'visitors') {
        const sockets = Array.isArray(activeSockets) ? activeSockets : []
        const lines = [
          `Online visitors: ${onlineCount ?? 1} (Socket: ${socketStatus})`,
          ...sockets.map(
            (s) =>
              `  ${String(s.visitorTag || 'Guest').padEnd(14)} app=${String(
                s.activeApp || 'desktop'
              ).padEnd(14)} since=${s.connectedAt || ''}`
          ),
        ]
        return { cwd: currentCwd, output: lines.join('\n') }
      }

      if (cmd === 'neofetch' || cmd === 'sysinfo') {
        await refreshTelemetry?.()
        return {
          cwd: currentCwd,
          output: [
            '  PixelOS 98 MERN Kernel',
            '  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
            `  OS:          PixelOS 98 (${telemetry?.platform || 'Web'})`,
            `  DB Mode:     ${telemetry?.dbMode || 'offline'}`,
            `  Socket:      ${socketStatus} (${onlineCount ?? 1} online)`,
            `  Resolution:  ${window.innerWidth}x${window.innerHeight}`,
            `  VFS Nodes:   ${nodeCount} active`,
          ].join('\n'),
        }
      }

      if (cmd === 'ls' || cmd === 'dir') {
        const targetPath = args[0] ? resolveRelativePath(args[0], currentCwd) : currentCwd
        const node = findNodeInTree(tree, targetPath)
        if (!node) throw new Error(`ls: ${targetPath}: No such file or directory`)
        if (node.type === 'file') {
          return { cwd: currentCwd, output: `  ${formatBytes(node.sizeBytes)}  ${node.name}` }
        }
        const kids = node.children || []
        if (kids.length === 0) return { cwd: currentCwd, output: '  (empty directory)' }
        return {
          cwd: currentCwd,
          output: kids
            .map((c) => {
              const tag = c.type === 'file' ? formatBytes(c.sizeBytes).padStart(7) : '<DIR>  '
              return `  ${tag}  ${c.name}${c.type === 'file' ? '' : '/'}`
            })
            .join('\n'),
        }
      }

      if (cmd === 'cd') {
        const target = args[0] ? resolveRelativePath(args[0], currentCwd) : '/C:'
        const node = findNodeInTree(tree, target)
        if (!node) throw new Error(`cd: ${target}: No such file or directory`)
        if (node.type === 'file') throw new Error(`cd: ${target}: Not a directory`)
        return { cwd: node.path, output: '' }
      }

      if (cmd === 'tree') {
        const target = args[0] ? resolveRelativePath(args[0], currentCwd) : currentCwd
        const node = findNodeInTree(tree, target)
        if (!node) throw new Error(`tree: ${target}: No such directory`)
        return { cwd: currentCwd, output: buildAsciiTree(node).join('\n') }
      }

      if (cmd === 'cat') {
        if (!args[0]) throw new Error('cat: missing file operand')
        const targetPath = resolveRelativePath(args[0], currentCwd)
        const node = await resolvePath(targetPath)
        if (!node) throw new Error(`cat: ${targetPath}: No such file`)
        if (node.type !== 'file') throw new Error(`cat: ${targetPath}: Is a directory`)
        return { cwd: currentCwd, output: node.content || '' }
      }

      if (cmd === 'mkdir') {
        if (!args[0]) throw new Error('mkdir: missing operand')
        const targetPath = resolveRelativePath(args[0], currentCwd)
        const idx = targetPath.lastIndexOf('/')
        const parentPath = idx <= 0 ? '/' : targetPath.slice(0, idx)
        const name = targetPath.slice(idx + 1)
        const created = await createFolder({ parentPath, name })
        return { cwd: currentCwd, output: `Created directory ${created.path}` }
      }

      if (cmd === 'touch') {
        if (!args[0]) throw new Error('touch: missing file operand')
        const targetPath = resolveRelativePath(args[0], currentCwd)
        const idx = targetPath.lastIndexOf('/')
        const parentPath = idx <= 0 ? '/' : targetPath.slice(0, idx)
        const name = targetPath.slice(idx + 1)
        const created = await createFile({ parentPath, name, content: '' })
        return { cwd: currentCwd, output: `Created file ${created.path}` }
      }

      if (cmd === 'echo') {
        const redirIdx = args.indexOf('>')
        if (redirIdx !== -1 && args[redirIdx + 1]) {
          const content = args.slice(0, redirIdx).join(' ')
          const targetPath = resolveRelativePath(args[redirIdx + 1], currentCwd)
          const saved = await saveFileAtPath(targetPath, content, { overwrite: true })
          return { cwd: currentCwd, output: `Wrote to ${saved.path}` }
        }
        return { cwd: currentCwd, output: `  ${args.join(' ')}` }
      }

      if (cmd === 'rm') {
        const permanent = args.includes('-f') || args.includes('-rf')
        const targetArg = args.find((a) => !a.startsWith('-'))
        if (!targetArg) throw new Error('rm: missing operand')
        const targetPath = resolveRelativePath(targetArg, currentCwd)
        const node = findNodeInTree(tree, targetPath)
        if (!node) throw new Error(`rm: ${targetPath}: No such file or directory`)
        await deleteNode(node.id, { permanent })
        return {
          cwd: currentCwd,
          output: `${permanent ? 'Deleted' : 'Moved to Recycle Bin'}: ${targetPath}`,
        }
      }

      if (cmd === 'open') {
        const target = args[0]
        if (!target) throw new Error('open: specify an app name or VFS file path')
        const appId = APP_ALIASES[target.toLowerCase()]
        if (appId) {
          return {
            cwd: currentCwd,
            output: `Launching ${appId}...`,
            action: { type: 'openApp', appId },
          }
        }
        const targetPath = resolveRelativePath(target, currentCwd)
        const node = findNodeInTree(tree, targetPath) || (await resolvePath(targetPath))
        if (!node) throw new Error(`open: ${targetPath}: Not found`)
        const resolvedTarget = getTargetAppForNode(node)
        return {
          cwd: currentCwd,
          output: `Opening ${node.path} in ${resolvedTarget?.appId || 'file_explorer'}...`,
          action: {
            type: 'openApp',
            appId: resolvedTarget?.appId || APPS.FILE_EXPLORER,
            path: node.path,
            node,
          },
        }
      }

      if (cmd === 'sudo' && args.join(' ').toLowerCase().startsWith('hire')) {
        return {
          cwd: currentCwd,
          output: [
            '  [sudo] password for recruiter: ********',
            '  ACCESS GRANTED — Candidate Profile Unlocked!',
            `  Candidate: ${portfolio?.owner?.name || 'John Doe'} — ${
              portfolio?.owner?.title || 'Full Stack Developer'
            }`,
            `  Email:     ${portfolio?.owner?.links?.email || 'john.doe@example.com'}`,
          ].join('\n'),
        }
      }

      return {
        cwd: currentCwd,
        output: `  '${rawCmd}' is not recognized. Type 'help'.`,
        isError: true,
      }
    },
    [
      telemetry,
      socketStatus,
      portfolio,
      systemLogs,
      activeSockets,
      onlineCount,
      nodeCount,
      tree,
      resolvePath,
      createFolder,
      createFile,
      saveFileAtPath,
      deleteNode,
      refreshLogs,
      refreshTelemetry,
    ]
  )

  const handleAction = useCallback(
    (action) => {
      if (!action || action.type !== 'openApp' || typeof launchApp !== 'function') return
      const node = action.node
      const launchData =
        node || action.path
          ? {
              nodeId: node?._id || node?.id,
              path: action.path || node?.path,
              fileId: node?._id || node?.id,
              filePath: action.path || node?.path,
              fileName: node?.name || (action.path ? action.path.split('/').pop() : undefined),
            }
          : null
      launchApp(action.appId, launchData)
      playSfx('click')
    },
    [launchApp, playSfx]
  )

  const executeCommand = useCallback(
    async (rawInput) => {
      const trimmed = rawInput.trim()
      if (!trimmed) return

      const tokens = tokenizeCommand(trimmed)
      const rawCmd = tokens[0] || ''
      const cmd = rawCmd.toLowerCase()
      const args = tokens.slice(1)

      if (cmd === 'clear' || cmd === 'cls') {
        setHistory([])
        return
      }

      appendLines([{ type: 'prompt', cwd, text: trimmed }])
      setRunning(true)

      try {
        // Normalize `visitors` alias to `who` for server endpoint while supporting offline fallback
        const serverCommand = cmd === 'visitors' ? 'who' : trimmed
        let res = null
        try {
          res = await systemApi.execTerminal(serverCommand, cwd)
        } catch (apiErr) {
          // If network/offline error, fall back to local VFS/OS state; if 4xx VFS error, surface it
          if (apiErr?.status === 0 || apiErr?.status === 408 || apiErr?.status >= 500) {
            res = await runOfflineFallback(cmd, rawCmd, args, cwd)
          } else {
            throw apiErr
          }
        }

        if (res?.clear) {
          setHistory([])
          return
        }

        if (res?.cwd) {
          setCwd(res.cwd)
        }

        let outputText = res?.output ?? ''

        // Enrich `neofetch` with live client viewport & socket status
        if (cmd === 'neofetch' && outputText && !outputText.includes('Resolution:')) {
          outputText = `${outputText}\n  Resolution:  ${window.innerWidth}x${window.innerHeight}\n  Socket:      ${socketStatus}`
        }

        // Enrich `visitors` with live socket status
        if (cmd === 'visitors' && outputText) {
          outputText = `${outputText}\n  Socket State: ${socketStatus}`
        }

        if (outputText) {
          appendLines([
            {
              type: res?.isError ? 'error' : 'output',
              text: outputText,
            },
          ])
        }

        if (res?.vfsChanged) {
          refreshTree({ silent: true })
        }

        if (res?.action) {
          handleAction(res.action)
        }
      } catch (err) {
        playSfx('error')
        appendLines([
          {
            type: 'error',
            text: `  ${err?.message || 'Command failed'}`,
          },
        ])
      } finally {
        setRunning(false)
      }
    },
    [cwd, appendLines, runOfflineFallback, socketStatus, refreshTree, handleAction, playSfx]
  )

  const submit = () => {
    const trimmed = input.trim()
    if (!trimmed || running) return
    setCmdHistory((h) => [trimmed, ...h])
    setCmdIdx(-1)
    setInput('')
    executeCommand(trimmed)
  }

  const handleTabComplete = () => {
    const parts = input.split(/\s+/)
    if (parts.length <= 1) {
      const prefix = (parts[0] || '').toLowerCase()
      if (!prefix) return
      const match = COMMAND_LIST.find((c) => c.startsWith(prefix))
      if (match) setInput(`${match} `)
      return
    }
    const last = parts[parts.length - 1]
    const currentNode = findNodeInTree(tree, cwd)
    const children = currentNode?.children || []
    const match = children.find((c) =>
      c.name.toLowerCase().startsWith(last.toLowerCase())
    )
    if (match) {
      parts[parts.length - 1] = match.name.includes(' ')
        ? `"${match.name}"`
        : match.name
      setInput(parts.join(' '))
    }
  }

  const handleKey = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      submit()
      return
    }
    if (e.key === 'Tab') {
      e.preventDefault()
      handleTabComplete()
      return
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') {
      e.preventDefault()
      setHistory([])
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (cmdHistory.length === 0) return
      const idx = Math.min(cmdIdx + 1, cmdHistory.length - 1)
      setCmdIdx(idx)
      setInput(cmdHistory[idx] ?? '')
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      const idx = Math.max(cmdIdx - 1, -1)
      setCmdIdx(idx)
      setInput(idx === -1 ? '' : cmdHistory[idx])
    }
  }

  return (
    <div
      className="h-full flex flex-col"
      style={{ background: 'var(--os-surface)' }}
    >
      {/* Terminal CRT Viewport */}
      <div
        className="flex-1 overflow-auto p-3 crt scanlines relative"
        style={{
          background: '#0a0a0a',
          color: '#00ff00',
          fontFamily: "'VT323', monospace",
          fontSize: 18,
          lineHeight: 1.4,
        }}
        onClick={() => {
          const sel = window.getSelection?.()?.toString()
          if (!sel) inputRef.current?.focus()
        }}
      >
        {history.map((line, i) => (
          <div key={i}>
            {line.type === 'prompt' && (
              <div>
                <span style={{ color: '#00ff00' }}>pixeluser@PixelOS</span>
                <span style={{ color: '#fff' }}>:</span>
                <span style={{ color: '#4488ff' }}>{line.cwd || cwd}$</span>
                <span style={{ color: '#fff' }}> {line.text}</span>
              </div>
            )}
            {line.type === 'output' && (
              <pre
                style={{
                  color: '#aaffaa',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  margin: 0,
                  fontFamily: "'VT323', monospace",
                }}
              >
                {line.text}
              </pre>
            )}
            {line.type === 'error' && (
              <pre
                style={{
                  color: '#ff6b6b',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  margin: 0,
                  fontFamily: "'VT323', monospace",
                }}
              >
                {line.text}
              </pre>
            )}
          </div>
        ))}

        {/* Live input line */}
        <div className="flex items-center">
          <span style={{ color: '#00ff00' }}>pixeluser@PixelOS</span>
          <span style={{ color: '#fff' }}>:</span>
          <span style={{ color: '#4488ff' }}>{cwd}$</span>
          <span style={{ color: '#fff' }}>&nbsp;</span>
          <input
            ref={inputRef}
            className="flex-1 bg-transparent outline-none"
            style={{
              color: '#fff',
              fontFamily: "'VT323', monospace",
              fontSize: 18,
              caretColor: '#00ff00',
            }}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            disabled={running}
            placeholder={running ? 'executing...' : ''}
            autoFocus
            spellCheck={false}
          />
        </div>
        <div ref={bottomRef} />
      </div>

      {/* Win98 Status Bar */}
      <div
        className="pixel-border-in mx-1 my-1 px-2 py-1 flex items-center justify-between gap-2"
        style={{
          background: 'var(--os-surface)',
          color: 'var(--os-text)',
          fontFamily: "'Press Start 2P', monospace",
          fontSize: 7,
        }}
      >
        <div className="flex items-center gap-2 truncate">
          <PixelIcon name="terminal" size={16} />
          <span className="truncate">CWD: {cwd}</span>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <span>VFS: {nodeCount}</span>
          <span>DB: {telemetry?.dbMode || 'checking'}</span>
          <span>
            {socketStatus === 'connected' ? `Online: ${onlineCount}` : socketStatus}
          </span>
        </div>
      </div>
    </div>
  )
}
