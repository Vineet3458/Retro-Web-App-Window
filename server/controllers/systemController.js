import { getDbMode, getDbStatus } from '../config/db.js'
import * as store from '../services/storeService.js'
import * as vfsService from '../services/vfsService.js'
import {
  getPresencePayload,
  getTelemetrySnapshot,
  emitSocket,
  logSystemEvent,
} from '../services/telemetryService.js'
import { SOCKET_EVENTS } from '../sockets/events.js'
import { asyncHandler } from '../middleware/errorHandler.js'

const JOKES = [
  'Why do programmers prefer dark mode?\nBecause light attracts bugs.',
  "Why do Java developers wear glasses?\nBecause they don't C#.",
  "A SQL query walks into a bar, walks up to two tables...\n'Can I JOIN you?'",
  'Why did the developer go broke?\nThey used up all their cache.',
  "Debugging: removing the extra 'l' from 'lol'.",
  'There are 10 types of people: those who understand binary, and those who do not.',
]

const APP_ALIASES = {
  portfolio: 'portfolio',
  explorer: 'file_explorer',
  'file_explorer': 'file_explorer',
  files: 'file_explorer',
  notepad: 'notepad',
  paint: 'paint',
  terminal: 'terminal',
  minesweeper: 'minesweeper',
  mediaplayer: 'media_player',
  'media_player': 'media_player',
  music: 'media_player',
  calculator: 'calculator',
  calc: 'calculator',
  settings: 'settings',
  about: 'about',
}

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

function formatSize(bytes) {
  if (!bytes) return '   0 B'
  if (bytes < 1024) return `${String(bytes).padStart(4)} B`
  return `${(bytes / 1024).toFixed(1).padStart(4)}KB`
}

function buildAsciiTree(node, prefix = '', isLast = true, isRoot = true) {
  const lines = []
  if (isRoot) {
    lines.push(`${node.path === '/' ? '/ (My Computer)' : node.path}`)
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

function findSubtreeNode(tree, targetPath) {
  if (!tree) return null
  if (tree.path === targetPath) return tree
  for (const child of tree.children || []) {
    const found = findSubtreeNode(child, targetPath)
    if (found) return found
  }
  return null
}

export const getHealth = asyncHandler(async (_req, res) => {
  res.json({
    ok: true,
    data: {
      status: 'ok',
      service: 'pixelos98-server',
      dbMode: getDbMode(),
      dbStatus: getDbStatus(),
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  })
})

export const getTelemetry = asyncHandler(async (_req, res) => {
  const snapshot = await getTelemetrySnapshot()
  res.json({ ok: true, data: snapshot })
})

export const getLogs = asyncHandler(async (req, res) => {
  const limit = req.query.limit ? Number(req.query.limit) : 30
  const type = req.query.type || undefined
  const events = await store.findSystemEvents({ type, limit })
  res.json({ ok: true, data: { events } })
})

export const execTerminalCommand = asyncHandler(async (req, res) => {
  const raw = String(req.body?.command || '').trim()
  let cwd = vfsService.normalizeVfsPath(req.body?.cwd || '/C:')

  // Ensure cwd defaults cleanly to an existing node
  const cwdNode = await store.findVfsNodeByPath(cwd)
  if (!cwdNode || cwdNode.type === 'file') {
    cwd = '/C:'
  }

  if (!raw) {
    return res.json({ ok: true, data: { output: '', cwd } })
  }

  const tokens = tokenizeCommand(raw)
  const rawCmd = tokens[0] || ''
  const cmd = rawCmd.toLowerCase()
  const args = tokens.slice(1)

  if (cmd === 'clear' || cmd === 'cls') {
    return res.json({ ok: true, data: { output: '', cwd, clear: true } })
  }

  if (cmd === 'help') {
    return res.json({
      ok: true,
      data: {
        cwd,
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
          '  who                  live Socket.IO online visitors',
          '  skills / projects / contact   live MongoDB portfolio data',
          '  scores [difficulty]  Minesweeper Top 10 leaderboard',
          '  logs / dmesg         recent system events',
          '  sudo hire me         interactive recruiter override',
          '  about / date / whoami / joke / matrix / clear',
        ].join('\n'),
      },
    })
  }

  if (cmd === 'about') {
    return res.json({
      ok: true,
      data: {
        cwd,
        output: [
          '  ██████╗ ██╗██╗  ██╗███████╗██╗      ██████╗ ███████╗',
          '  ██╔══██╗██║╚██╗██╔╝██╔════╝██║     ██╔═══██╗██╔════╝',
          '  ██████╔╝██║ ╚███╔╝ █████╗  ██║     ██║   ██║███████╗',
          '  ██╔═══╝ ██║ ██╔██╗ ██╔══╝  ██║     ██║   ██║╚════██║',
          '  ██║     ██║██╔╝ ██╗███████╗███████╗╚██████╔╝███████║',
          '  ╚═╝     ╚═╝╚═╝  ╚═╝╚══════╝╚══════╝ ╚═════╝ ╚══════╝',
          '',
          '  PixelOS 98 — MERN + MVC Edition v2.0.0',
          `  Persistence: ${getDbMode()} | Real-time: Socket.IO`,
        ].join('\n'),
      },
    })
  }

  if (cmd === 'pwd') {
    return res.json({ ok: true, data: { cwd, output: `  ${cwd}` } })
  }

  if (cmd === 'whoami') {
    return res.json({ ok: true, data: { cwd, output: '  pixeluser' } })
  }

  if (cmd === 'date') {
    return res.json({ ok: true, data: { cwd, output: `  ${new Date().toString()}` } })
  }

  if (cmd === 'neofetch' || cmd === 'sysinfo') {
    const snap = await getTelemetrySnapshot()
    return res.json({
      ok: true,
      data: {
        cwd,
        output: [
          '  PixelOS 98 MERN Kernel',
          '  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
          `  OS:          PixelOS 98 (${snap.platform})`,
          `  Runtime:     Node.js ${snap.nodeVersion}`,
          `  DB Mode:     ${snap.dbMode}`,
          `  Uptime:      ${snap.uptimeSeconds}s`,
          `  Heap Used:   ${snap.memoryUsage.heapUsedMb} MB`,
          `  Online:      ${snap.onlineCount} socket(s)`,
          `  VFS Nodes:   ${snap.counts.activeVfsNodes} active (${snap.counts.trashedVfsNodes} trashed)`,
          `  High Scores: ${snap.counts.highScores} | Messages: ${snap.counts.messages}`,
        ].join('\n'),
      },
    })
  }

  if (cmd === 'who') {
    const presence = getPresencePayload()
    const lines = [
      `Online visitors: ${presence.onlineCount}`,
      ...presence.activeSockets.map(
        (s) => `  ${s.visitorTag.padEnd(14)} app=${s.activeApp.padEnd(14)} since=${s.connectedAt}`
      ),
    ]
    return res.json({ ok: true, data: { cwd, output: lines.join('\n') } })
  }

  if (cmd === 'ls' || cmd === 'dir') {
    const targetPath = args[0] ? vfsService.normalizeVfsPath(args[0], cwd) : cwd
    const resolved = await vfsService.resolvePath(targetPath, cwd)
    if (resolved.node.type === 'file') {
      return res.json({
        ok: true,
        data: {
          cwd,
          output: `  ${formatSize(resolved.node.sizeBytes)}  ${resolved.node.name}`,
        },
      })
    }
    if (resolved.children.length === 0) {
      return res.json({ ok: true, data: { cwd, output: '  (empty directory)' } })
    }
    const lines = resolved.children.map((c) => {
      const tag = c.type === 'file' ? formatSize(c.sizeBytes) : '<DIR> '
      const suffix = c.type === 'file' ? '' : '/'
      return `  ${tag}  ${c.name}${suffix}`
    })
    return res.json({ ok: true, data: { cwd, output: lines.join('\n') } })
  }

  if (cmd === 'cd') {
    const target = args[0] || '/C:'
    const nextPath = vfsService.normalizeVfsPath(target, cwd)
    const resolved = await vfsService.resolvePath(nextPath, cwd)
    if (resolved.node.type === 'file') {
      return res.json({
        ok: true,
        data: { cwd, output: `cd: ${nextPath}: Not a directory` },
      })
    }
    return res.json({ ok: true, data: { cwd: resolved.path, output: '' } })
  }

  if (cmd === 'tree') {
    const target = args[0] ? vfsService.normalizeVfsPath(args[0], cwd) : cwd
    const { tree } = await vfsService.getTree()
    const startNode = findSubtreeNode(tree, target)
    if (!startNode) {
      return res.json({ ok: true, data: { cwd, output: `tree: ${target}: No such directory` } })
    }
    return res.json({
      ok: true,
      data: { cwd, output: buildAsciiTree(startNode).join('\n') },
    })
  }

  if (cmd === 'cat') {
    if (!args[0]) {
      return res.json({ ok: true, data: { cwd, output: 'cat: missing file operand' } })
    }
    const targetPath = vfsService.normalizeVfsPath(args[0], cwd)
    const resolved = await vfsService.resolvePath(targetPath, cwd)
    if (resolved.node.type !== 'file') {
      return res.json({ ok: true, data: { cwd, output: `cat: ${targetPath}: Is a directory` } })
    }
    if (String(resolved.node.mimeType).startsWith('image/')) {
      return res.json({
        ok: true,
        data: {
          cwd,
          output: `[Binary image ${resolved.node.mimeType}, ${resolved.node.sizeBytes} bytes — run "open ${resolved.node.path}" to view in MS Paint]`,
        },
      })
    }
    return res.json({ ok: true, data: { cwd, output: resolved.node.content || '' } })
  }

  if (cmd === 'mkdir') {
    if (!args[0]) {
      return res.json({ ok: true, data: { cwd, output: 'mkdir: missing operand' } })
    }
    const targetPath = vfsService.normalizeVfsPath(args[0], cwd)
    const lastSlash = targetPath.lastIndexOf('/')
    const parentPath = lastSlash <= 0 ? '/' : targetPath.slice(0, lastSlash)
    const name = targetPath.slice(lastSlash + 1)
    const node = await vfsService.createNode({
      parentPath,
      name,
      type: 'folder',
      createdBy: 'terminal',
    })
    emitSocket(SOCKET_EVENTS.VFS_CREATED, { node })
    emitSocket(SOCKET_EVENTS.VFS_TREE_SYNC, { reason: 'terminal-mkdir', path: node.path })
    await logSystemEvent({
      type: 'VFS_CREATE',
      source: 'terminal',
      message: `Terminal created folder ${node.path}`,
      metadata: { path: node.path },
    })
    return res.json({
      ok: true,
      data: { cwd, output: `Created directory ${node.path}`, vfsChanged: true },
    })
  }

  if (cmd === 'touch') {
    if (!args[0]) {
      return res.json({ ok: true, data: { cwd, output: 'touch: missing file operand' } })
    }
    const targetPath = vfsService.normalizeVfsPath(args[0], cwd)
    const existing = await store.findVfsNodeByPath(targetPath)
    if (existing) {
      return res.json({ ok: true, data: { cwd, output: `Updated timestamp for ${existing.path}` } })
    }
    const lastSlash = targetPath.lastIndexOf('/')
    const parentPath = lastSlash <= 0 ? '/' : targetPath.slice(0, lastSlash)
    const name = targetPath.slice(lastSlash + 1)
    const node = await vfsService.createNode({
      parentPath,
      name,
      type: 'file',
      content: '',
      createdBy: 'terminal',
    })
    emitSocket(SOCKET_EVENTS.VFS_CREATED, { node })
    emitSocket(SOCKET_EVENTS.VFS_TREE_SYNC, { reason: 'terminal-touch', path: node.path })
    await logSystemEvent({
      type: 'VFS_CREATE',
      source: 'terminal',
      message: `Terminal created file ${node.path}`,
      metadata: { path: node.path },
    })
    return res.json({
      ok: true,
      data: { cwd, output: `Created file ${node.path}`, vfsChanged: true },
    })
  }

  if (cmd === 'echo') {
    const appendIdx = args.indexOf('>>')
    const writeIdx = args.indexOf('>')
    const redirIdx = appendIdx !== -1 ? appendIdx : writeIdx
    if (redirIdx !== -1 && args[redirIdx + 1]) {
      const isAppend = appendIdx !== -1
      const text = args.slice(0, redirIdx).join(' ')
      const targetPath = vfsService.normalizeVfsPath(args[redirIdx + 1], cwd)
      const existing = await store.findVfsNodeByPath(targetPath)
      if (existing) {
        if (existing.type !== 'file') {
          return res.json({ ok: true, data: { cwd, output: `echo: ${targetPath}: Is a directory` } })
        }
        const nextContent = isAppend
          ? `${existing.content ? `${existing.content}\n` : ''}${text}`
          : text
        const updated = await vfsService.updateNode(existing._id, { content: nextContent })
        emitSocket(SOCKET_EVENTS.VFS_UPDATED, { node: updated })
        return res.json({
          ok: true,
          data: { cwd, output: `Wrote ${updated.sizeBytes} bytes to ${updated.path}`, vfsChanged: true },
        })
      }
      const lastSlash = targetPath.lastIndexOf('/')
      const parentPath = lastSlash <= 0 ? '/' : targetPath.slice(0, lastSlash)
      const name = targetPath.slice(lastSlash + 1)
      const created = await vfsService.createNode({
        parentPath,
        name,
        type: 'file',
        content: text,
        createdBy: 'terminal',
      })
      emitSocket(SOCKET_EVENTS.VFS_CREATED, { node: created })
      emitSocket(SOCKET_EVENTS.VFS_TREE_SYNC, { reason: 'terminal-echo', path: created.path })
      return res.json({
        ok: true,
        data: { cwd, output: `Created ${created.path} (${created.sizeBytes} bytes)`, vfsChanged: true },
      })
    }
    return res.json({ ok: true, data: { cwd, output: `  ${args.join(' ')}` } })
  }

  if (cmd === 'rm') {
    const permanent = args.includes('-f') || args.includes('-rf')
    const targetArg = args.find((a) => !a.startsWith('-'))
    if (!targetArg) {
      return res.json({ ok: true, data: { cwd, output: 'rm: missing operand' } })
    }
    const targetPath = vfsService.normalizeVfsPath(targetArg, cwd)
    const node = await store.findVfsNodeByPath(targetPath)
    if (!node) {
      return res.json({ ok: true, data: { cwd, output: `rm: ${targetPath}: No such file or directory` } })
    }
    const result = await vfsService.deleteNode(node._id, { permanent })
    emitSocket(SOCKET_EVENTS.VFS_DELETED, {
      id: result.id,
      permanent: result.permanent,
      path: result.path,
    })
    emitSocket(SOCKET_EVENTS.VFS_TREE_SYNC, { reason: 'terminal-rm', path: result.path })
    await logSystemEvent({
      type: 'VFS_DELETE',
      source: 'terminal',
      message: `Terminal ${result.permanent ? 'deleted' : 'trashed'} ${result.path}`,
      metadata: result,
    })
    return res.json({
      ok: true,
      data: {
        cwd,
        output: `${result.permanent ? 'Deleted' : 'Moved to Recycle Bin'}: ${result.path}`,
        vfsChanged: true,
      },
    })
  }

  if (cmd === 'open') {
    const target = args[0]
    if (!target) {
      return res.json({ ok: true, data: { cwd, output: 'open: specify an app name or VFS file path' } })
    }
    const appId = APP_ALIASES[target.toLowerCase()]
    if (appId) {
      return res.json({
        ok: true,
        data: {
          cwd,
          output: `Launching ${appId}...`,
          action: { type: 'openApp', appId },
        },
      })
    }
    const targetPath = vfsService.normalizeVfsPath(target, cwd)
    const resolved = await vfsService.resolvePath(targetPath, cwd)
    const node = resolved.node
    let launchApp = 'file_explorer'
    if (node.type === 'file') {
      launchApp = String(node.mimeType).startsWith('image/') ? 'paint' : 'notepad'
    }
    return res.json({
      ok: true,
      data: {
        cwd,
        output: `Opening ${node.path} in ${launchApp}...`,
        action: { type: 'openApp', appId: launchApp, path: node.path, node },
      },
    })
  }

  if (cmd === 'skills') {
    const profile = await store.getPortfolioProfile('main')
    const lines = (profile?.skills || []).map(
      (cat) => `  ${cat.category.padEnd(10)}: ${cat.items.map((i) => `${i.name} (${i.level}%)`).join(', ')}`
    )
    return res.json({ ok: true, data: { cwd, output: lines.join('\n') || '  No skills seeded.' } })
  }

  if (cmd === 'projects') {
    const profile = await store.getPortfolioProfile('main')
    const lines = (profile?.projects || []).map(
      (p) => `  [${p.status}] ${p.title.padEnd(16)} (${p.year}) — ${p.tech.join(', ')}`
    )
    return res.json({ ok: true, data: { cwd, output: lines.join('\n') || '  No projects seeded.' } })
  }

  if (cmd === 'contact') {
    const profile = await store.getPortfolioProfile('main')
    const links = profile?.owner?.links || {}
    return res.json({
      ok: true,
      data: {
        cwd,
        output: [
          `  Name:     ${profile?.owner?.name || 'John Doe'}`,
          `  Email:    ${links.email || 'john.doe@example.com'}`,
          `  GitHub:   ${links.github || 'github.com/johndoe'}`,
          `  LinkedIn: ${links.linkedin || 'linkedin.com/in/johndoe'}`,
          `  Website:  ${links.website || 'johndoe.dev'}`,
        ].join('\n'),
      },
    })
  }

  if (cmd === 'scores') {
    const diff = ['beginner', 'intermediate', 'expert'].includes(args[0]?.toLowerCase())
      ? args[0].toLowerCase()
      : undefined
    const scores = await store.findHighScores({ difficulty: diff, limit: 10 })
    if (scores.length === 0) {
      return res.json({ ok: true, data: { cwd, output: '  No Minesweeper scores recorded yet.' } })
    }
    const lines = [
      `Minesweeper Leaderboard (${diff || 'all'}):`,
      ...scores.map(
        (s, idx) => `  #${String(idx + 1).padEnd(2)} ${s.playerName.padEnd(14)} ${String(s.timeSeconds).padStart(3)}s  [${s.difficulty}]`
      ),
    ]
    return res.json({ ok: true, data: { cwd, output: lines.join('\n') } })
  }

  if (cmd === 'logs' || cmd === 'dmesg') {
    const events = await store.findSystemEvents({ limit: 15 })
    const lines = events.map(
      (ev) => `  [${new Date(ev.createdAt).toLocaleTimeString()}] ${ev.type.padEnd(15)} ${ev.message}`
    )
    return res.json({ ok: true, data: { cwd, output: lines.join('\n') || '  No events logged.' } })
  }

  if (cmd === 'sudo') {
    const sub = args.join(' ').toLowerCase()
    if (sub === 'hire me' || sub === 'hire') {
      const profile = await store.getPortfolioProfile('main')
      await logSystemEvent({
        type: 'SYSTEM',
        source: 'terminal',
        message: 'Recruiter triggered `sudo hire me` command!',
        metadata: { cwd },
      })
      return res.json({
        ok: true,
        data: {
          cwd,
          output: [
            '  [sudo] password for recruiter: ********',
            '  ACCESS GRANTED — Candidate Profile Unlocked!',
            '',
            `  Candidate: ${profile?.owner?.name || 'John Doe'} — ${profile?.owner?.title || 'Full Stack Developer'}`,
            `  Email:     ${profile?.owner?.links?.email || 'john.doe@example.com'}`,
            '  Status:    Ready to build scalable MERN & AI products.',
            '  Tip:       Run "open portfolio" to send a direct message!',
          ].join('\n'),
        },
      })
    }
    return res.json({
      ok: true,
      data: {
        cwd,
        output: `pixeluser is not in the sudoers file for '${args.join(' ')}'. This incident will be logged.`,
      },
    })
  }

  if (cmd === 'joke') {
    return res.json({
      ok: true,
      data: {
        cwd,
        output: `  ${JOKES[Math.floor(Math.random() * JOKES.length)]}`,
      },
    })
  }

  if (cmd === 'matrix') {
    return res.json({
      ok: true,
      data: {
        cwd,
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
      },
    })
  }

  return res.json({
    ok: true,
    data: {
      cwd,
      output: `  '${rawCmd}' is not recognized as an internal or external command. Type 'help'.`,
    },
  })
})
