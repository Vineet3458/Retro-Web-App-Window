import fs from 'fs/promises'
import path from 'path'
import mongoose from 'mongoose'
import env from '../config/env.js'
import { getDbMode } from '../config/db.js'
import VfsNode from '../models/VfsNode.js'
import PortfolioProfile from '../models/PortfolioProfile.js'
import Message from '../models/Message.js'
import OsSettings from '../models/OsSettings.js'
import HighScore from '../models/HighScore.js'
import SystemEvent from '../models/SystemEvent.js'

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000
const MAX_CONTENT_BYTES = 2 * 1024 * 1024

const EMPTY_STORE = () => ({
  vfsNodes: [],
  portfolioProfiles: [],
  messages: [],
  osSettings: [],
  highScores: [],
  systemEvents: [],
})

let jsonCache = null
let writeQueue = Promise.resolve()

function newId() {
  return new mongoose.Types.ObjectId().toString()
}

function isValidObjectId(id) {
  return typeof id === 'string' && mongoose.Types.ObjectId.isValid(id)
}

function toPlainId(val) {
  if (val === null || val === undefined) return null
  return String(val)
}

function normalizeDoc(doc) {
  if (!doc) return null
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc }
  if (obj._id !== undefined) obj._id = String(obj._id)
  if (obj.parentId !== undefined) obj.parentId = toPlainId(obj.parentId)
  if (obj.originalParentId !== undefined) obj.originalParentId = toPlainId(obj.originalParentId)
  delete obj.__v
  return obj
}

async function readJsonStore() {
  if (jsonCache) return jsonCache
  try {
    const raw = await fs.readFile(env.jsonDbPath, 'utf8')
    const parsed = JSON.parse(raw)
    jsonCache = { ...EMPTY_STORE(), ...parsed }
  } catch {
    jsonCache = EMPTY_STORE()
    await persistJsonStore(jsonCache)
  }
  return jsonCache
}

function persistJsonStore(store) {
  const task = writeQueue.then(async () => {
    const dir = path.dirname(env.jsonDbPath)
    await fs.mkdir(dir, { recursive: true })
    const tmpPath = `${env.jsonDbPath}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2)}.tmp`
    const payload = JSON.stringify(store, null, 2)
    await fs.writeFile(tmpPath, payload, 'utf8')
    await fs.rename(tmpPath, env.jsonDbPath)
  })
  writeQueue = task.catch(() => {})
  return task
}

function mutateJsonStore(fn) {
  const task = writeQueue.then(async () => {
    const store = await readJsonStore()
    const result = await fn(store)
    const dir = path.dirname(env.jsonDbPath)
    await fs.mkdir(dir, { recursive: true })
    const tmpPath = `${env.jsonDbPath}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2)}.tmp`
    const payload = JSON.stringify(store, null, 2)
    await fs.writeFile(tmpPath, payload, 'utf8')
    await fs.rename(tmpPath, env.jsonDbPath)
    return result
  })
  writeQueue = task.catch(() => {})
  return task
}

function isMongo() {
  return getDbMode() === 'mongodb' && mongoose.connection.readyState === 1
}

export function resetJsonCache() {
  jsonCache = null
}

/* ─────────────────────────── VFS NODES ─────────────────────────── */

export async function findVfsNodes(filter = {}, sort = { type: 1, name: 1 }) {
  if (isMongo()) {
    const docs = await VfsNode.find(filter).sort(sort).lean()
    return docs.map(normalizeDoc)
  }
  const store = await readJsonStore()
  let items = store.vfsNodes.filter((n) => {
    if (filter.parentId !== undefined && toPlainId(n.parentId) !== toPlainId(filter.parentId)) return false
    if (filter.isTrashed !== undefined && Boolean(n.isTrashed) !== Boolean(filter.isTrashed)) return false
    if (filter.type !== undefined && n.type !== filter.type) return false
    if (filter.path !== undefined && n.path !== filter.path) return false
    if (filter.name !== undefined && n.name !== filter.name) return false
    return true
  })
  const sortKeys = Object.entries(sort)
  items = [...items].sort((a, b) => {
    for (const [k, dir] of sortKeys) {
      const av = a[k] ?? ''
      const bv = b[k] ?? ''
      if (av < bv) return -1 * dir
      if (av > bv) return 1 * dir
    }
    return 0
  })
  return items.map(normalizeDoc)
}

export async function findVfsNodeById(id) {
  const sid = toPlainId(id)
  if (!sid) return null
  if (isMongo()) {
    if (!isValidObjectId(sid)) return null
    const doc = await VfsNode.findById(sid).lean()
    return normalizeDoc(doc)
  }
  const store = await readJsonStore()
  const found = store.vfsNodes.find((n) => String(n._id) === sid)
  return normalizeDoc(found)
}

export async function findVfsNodeByPath(nodePath, { includeTrashed = false } = {}) {
  if (!nodePath) return null
  if (isMongo()) {
    const query = includeTrashed ? { path: nodePath } : { path: nodePath, isTrashed: false }
    const doc = await VfsNode.findOne(query).lean()
    return normalizeDoc(doc)
  }
  const store = await readJsonStore()
  const found = store.vfsNodes.find(
    (n) => n.path === nodePath && (includeTrashed || !n.isTrashed)
  )
  return normalizeDoc(found)
}

export async function findVfsNodeByParentAndName(parentId, name, { isTrashed = false } = {}) {
  const pid = toPlainId(parentId)
  if (isMongo()) {
    if (pid && !isValidObjectId(pid)) return null
    const doc = await VfsNode.findOne({ parentId: pid, name, isTrashed }).lean()
    return normalizeDoc(doc)
  }
  const store = await readJsonStore()
  const found = store.vfsNodes.find(
    (n) => toPlainId(n.parentId) === pid && n.name === name && Boolean(n.isTrashed) === Boolean(isTrashed)
  )
  return normalizeDoc(found)
}

export async function createVfsNode(data) {
  const content = data.content ?? ''
  if (Buffer.byteLength(content, 'utf8') > MAX_CONTENT_BYTES) {
    const err = new Error('File content exceeds the 2MB limit')
    err.statusCode = 400
    throw err
  }

  if (isMongo()) {
    const created = await VfsNode.create(data)
    return normalizeDoc(created)
  }

  return mutateJsonStore((store) => {
    if (store.vfsNodes.some((n) => n.path === data.path)) {
      const err = new Error(`Path already exists: ${data.path}`)
      err.statusCode = 409
      throw err
    }
    const now = new Date().toISOString()
    const contentBytes = Buffer.byteLength(content, 'utf8')
    const sizeBytes =
      data.type === 'file'
        ? contentBytes > 0
          ? contentBytes
          : Number(data.sizeBytes) || 0
        : 0

    const node = {
      _id: data._id ? String(data._id) : newId(),
      name: String(data.name).trim(),
      type: data.type,
      parentId: toPlainId(data.parentId),
      path: data.path,
      mimeType: data.mimeType || 'application/octet-stream',
      extension: (data.extension || '').toLowerCase(),
      content,
      sizeBytes,
      icon: data.icon || 'file_text',
      isSystem: Boolean(data.isSystem),
      isTrashed: Boolean(data.isTrashed),
      originalParentId: toPlainId(data.originalParentId),
      originalPath: data.originalPath ?? null,
      createdBy: data.createdBy || 'system',
      createdAt: now,
      updatedAt: now,
    }
    store.vfsNodes.push(node)
    return normalizeDoc(node)
  })
}

export async function updateVfsNode(id, patch) {
  const sid = toPlainId(id)
  if (!sid) return null

  if (patch.content !== undefined && Buffer.byteLength(patch.content || '', 'utf8') > MAX_CONTENT_BYTES) {
    const err = new Error('File content exceeds the 2MB limit')
    err.statusCode = 400
    throw err
  }

  if (isMongo()) {
    if (!isValidObjectId(sid)) return null
    const doc = await VfsNode.findById(sid)
    if (!doc) return null
    Object.assign(doc, patch)
    await doc.save()
    return normalizeDoc(doc)
  }

  return mutateJsonStore((store) => {
    const idx = store.vfsNodes.findIndex((n) => String(n._id) === sid)
    if (idx === -1) return null
    const current = store.vfsNodes[idx]
    const next = {
      ...current,
      ...patch,
      _id: current._id,
      updatedAt: new Date().toISOString(),
    }
    if (patch.parentId !== undefined) next.parentId = toPlainId(patch.parentId)
    if (patch.originalParentId !== undefined) next.originalParentId = toPlainId(patch.originalParentId)
    if (next.type === 'file') {
      if (patch.content !== undefined) {
        next.sizeBytes = Buffer.byteLength(next.content || '', 'utf8')
      }
    } else {
      next.sizeBytes = 0
    }
    store.vfsNodes[idx] = next
    return normalizeDoc(next)
  })
}

export async function deleteVfsNodesByIds(ids) {
  const stringIds = ids.map((id) => String(id))
  if (stringIds.length === 0) return 0

  if (isMongo()) {
    const validIds = stringIds.filter(isValidObjectId)
    if (validIds.length === 0) return 0
    const res = await VfsNode.deleteMany({ _id: { $in: validIds } })
    return res.deletedCount || 0
  }

  return mutateJsonStore((store) => {
    const idSet = new Set(stringIds)
    const before = store.vfsNodes.length
    store.vfsNodes = store.vfsNodes.filter((n) => !idSet.has(String(n._id)))
    return before - store.vfsNodes.length
  })
}

export async function countVfsNodes(filter = {}) {
  if (isMongo()) {
    return VfsNode.countDocuments(filter)
  }
  const list = await findVfsNodes(filter)
  return list.length
}

/* ─────────────────────────── PORTFOLIO ─────────────────────────── */

export async function getPortfolioProfile(slug = 'main') {
  if (isMongo()) {
    const doc = await PortfolioProfile.findOne({ slug }).lean()
    return normalizeDoc(doc)
  }
  const store = await readJsonStore()
  const found = store.portfolioProfiles.find((p) => p.slug === slug)
  return normalizeDoc(found)
}

export async function upsertPortfolioProfile(slug = 'main', data) {
  if (isMongo()) {
    const doc = await PortfolioProfile.findOneAndUpdate(
      { slug },
      { $set: { ...data, slug } },
      { new: true, upsert: true, runValidators: true }
    ).lean()
    return normalizeDoc(doc)
  }

  return mutateJsonStore((store) => {
    const idx = store.portfolioProfiles.findIndex((p) => p.slug === slug)
    const now = new Date().toISOString()
    if (idx === -1) {
      const created = {
        _id: newId(),
        slug,
        ...data,
        createdAt: now,
        updatedAt: now,
      }
      store.portfolioProfiles.push(created)
      return normalizeDoc(created)
    }
    const existing = store.portfolioProfiles[idx]
    const updated = {
      ...existing,
      ...data,
      owner: data.owner ? { ...(existing.owner || {}), ...data.owner } : existing.owner,
      slug,
      _id: existing._id,
      updatedAt: now,
    }
    store.portfolioProfiles[idx] = updated
    return normalizeDoc(updated)
  })
}

/* ─────────────────────────── MESSAGES ─────────────────────────── */

export async function findMessages({ channel, isRead, limit = 50 } = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200)
  if (isMongo()) {
    const filter = {}
    if (channel) filter.channel = channel
    if (typeof isRead === 'boolean') filter.isRead = isRead
    const docs = await Message.find(filter).sort({ createdAt: -1 }).limit(safeLimit).lean()
    return docs.map(normalizeDoc)
  }

  const store = await readJsonStore()
  return store.messages
    .filter((m) => {
      if (channel && m.channel !== channel) return false
      if (typeof isRead === 'boolean' && Boolean(m.isRead) !== isRead) return false
      return true
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, safeLimit)
    .map(normalizeDoc)
}

export async function findMessageById(id) {
  const sid = toPlainId(id)
  if (!sid) return null
  if (isMongo()) {
    if (!isValidObjectId(sid)) return null
    const doc = await Message.findById(sid).lean()
    return normalizeDoc(doc)
  }
  const store = await readJsonStore()
  const found = store.messages.find((m) => String(m._id) === sid)
  return normalizeDoc(found)
}

export async function countUnreadMessages(filter = {}) {
  if (isMongo()) {
    return Message.countDocuments({ ...filter, isRead: false })
  }
  const store = await readJsonStore()
  return store.messages.filter((m) => {
    if (m.isRead) return false
    if (filter.channel && m.channel !== filter.channel) return false
    return true
  }).length
}

export async function countMessages(filter = {}) {
  if (isMongo()) {
    return Message.countDocuments(filter)
  }
  const store = await readJsonStore()
  return store.messages.filter((m) => (!filter.channel || m.channel === filter.channel)).length
}

export async function createMessage(data) {
  if (isMongo()) {
    const created = await Message.create(data)
    return normalizeDoc(created)
  }

  return mutateJsonStore((store) => {
    const now = new Date().toISOString()
    const created = {
      _id: newId(),
      senderName: String(data.senderName).trim(),
      senderEmail: (data.senderEmail || '').trim(),
      subject: (data.subject || '').trim(),
      body: String(data.body).trim(),
      channel: data.channel || 'contact',
      isRead: Boolean(data.isRead),
      visitorTag: (data.visitorTag || 'Visitor').trim(),
      createdAt: now,
      updatedAt: now,
    }
    store.messages.push(created)
    return normalizeDoc(created)
  })
}

export async function markMessageRead(id, isRead = true) {
  const sid = toPlainId(id)
  if (!sid) return null
  if (isMongo()) {
    if (!isValidObjectId(sid)) return null
    const doc = await Message.findByIdAndUpdate(
      sid,
      { $set: { isRead: Boolean(isRead) } },
      { new: true }
    ).lean()
    return normalizeDoc(doc)
  }

  return mutateJsonStore((store) => {
    const idx = store.messages.findIndex((m) => String(m._id) === sid)
    if (idx === -1) return null
    store.messages[idx] = {
      ...store.messages[idx],
      isRead: Boolean(isRead),
      updatedAt: new Date().toISOString(),
    }
    return normalizeDoc(store.messages[idx])
  })
}

export async function deleteMessageById(id) {
  const sid = toPlainId(id)
  if (!sid) return null
  if (isMongo()) {
    if (!isValidObjectId(sid)) return null
    const doc = await Message.findByIdAndDelete(sid).lean()
    return normalizeDoc(doc)
  }

  return mutateJsonStore((store) => {
    const idx = store.messages.findIndex((m) => String(m._id) === sid)
    if (idx === -1) return null
    const [removed] = store.messages.splice(idx, 1)
    return normalizeDoc(removed)
  })
}

/* ─────────────────────────── OS SETTINGS ─────────────────────────── */

export async function getOsSettings(profileKey = 'default') {
  if (isMongo()) {
    const doc = await OsSettings.findOne({ profileKey }).lean()
    return normalizeDoc(doc)
  }
  const store = await readJsonStore()
  const found = store.osSettings.find((s) => s.profileKey === profileKey)
  return normalizeDoc(found)
}

export async function upsertOsSettings(profileKey = 'default', patch = {}) {
  if (isMongo()) {
    const current = await OsSettings.findOne({ profileKey })
    if (!current) {
      const created = await OsSettings.create({ profileKey, ...patch })
      return normalizeDoc(created)
    }
    const nextSoundScheme = patch.soundScheme
      ? { ...(current.soundScheme?.toObject?.() || current.soundScheme || {}), ...patch.soundScheme }
      : current.soundScheme
    Object.assign(current, patch, { soundScheme: nextSoundScheme, profileKey })
    await current.save()
    return normalizeDoc(current)
  }

  return mutateJsonStore((store) => {
    const idx = store.osSettings.findIndex((s) => s.profileKey === profileKey)
    const now = new Date().toISOString()
    if (idx === -1) {
      const created = {
        _id: newId(),
        profileKey,
        wallpaperId: 'city',
        theme: 'win98-classic',
        crtScanlines: false,
        animations: true,
        soundEnabled: true,
        skipBoot: false,
        desktopIconSize: 'medium',
        ...patch,
        soundScheme: {
          startup: 'chime.wav',
          shutdown: 'chime.wav',
          click: 'click.wav',
          error: 'beep.wav',
          notify: 'tada.wav',
          minimize: 'click.wav',
          ...(patch.soundScheme || {}),
        },
        createdAt: now,
        updatedAt: now,
      }
      store.osSettings.push(created)
      return normalizeDoc(created)
    }
    const existing = store.osSettings[idx]
    const updated = {
      ...existing,
      ...patch,
      soundScheme: {
        ...(existing.soundScheme || {}),
        ...(patch.soundScheme || {}),
      },
      profileKey,
      _id: existing._id,
      updatedAt: now,
    }
    store.osSettings[idx] = updated
    return normalizeDoc(updated)
  })
}

export async function resetOsSettings(profileKey = 'default', defaults = {}) {
  if (isMongo()) {
    const doc = await OsSettings.findOneAndUpdate(
      { profileKey },
      { $set: { ...defaults, profileKey } },
      { new: true, upsert: true, runValidators: true }
    ).lean()
    return normalizeDoc(doc)
  }

  return mutateJsonStore((store) => {
    const idx = store.osSettings.findIndex((s) => s.profileKey === profileKey)
    const now = new Date().toISOString()
    const fresh = {
      _id: idx !== -1 ? store.osSettings[idx]._id : newId(),
      profileKey,
      ...defaults,
      createdAt: idx !== -1 ? store.osSettings[idx].createdAt : now,
      updatedAt: now,
    }
    if (idx === -1) {
      store.osSettings.push(fresh)
    } else {
      store.osSettings[idx] = fresh
    }
    return normalizeDoc(fresh)
  })
}

/* ─────────────────────────── HIGH SCORES ─────────────────────────── */

export async function findHighScores({ game = 'minesweeper', difficulty, limit = 10 } = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 100)
  if (isMongo()) {
    const filter = { game }
    if (difficulty) filter.difficulty = difficulty
    const docs = await HighScore.find(filter)
      .sort({ timeSeconds: 1, createdAt: 1 })
      .limit(safeLimit)
      .lean()
    return docs.map(normalizeDoc)
  }

  const store = await readJsonStore()
  return store.highScores
    .filter((s) => {
      if (game && s.game !== game) return false
      if (difficulty && s.difficulty !== difficulty) return false
      return true
    })
    .sort((a, b) => {
      if (a.timeSeconds !== b.timeSeconds) return a.timeSeconds - b.timeSeconds
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    })
    .slice(0, safeLimit)
    .map(normalizeDoc)
}

export async function createHighScore(data) {
  if (isMongo()) {
    const created = await HighScore.create(data)
    return normalizeDoc(created)
  }

  return mutateJsonStore((store) => {
    const now = new Date().toISOString()
    const created = {
      _id: newId(),
      game: data.game || 'minesweeper',
      playerName: String(data.playerName).trim(),
      difficulty: data.difficulty || 'beginner',
      timeSeconds: Number(data.timeSeconds),
      rows: Number(data.rows) || 9,
      cols: Number(data.cols) || 9,
      mines: Number(data.mines) || 10,
      createdAt: now,
      updatedAt: now,
    }
    store.highScores.push(created)
    return normalizeDoc(created)
  })
}

export async function countHighScores(filter = {}) {
  if (isMongo()) {
    return HighScore.countDocuments(filter)
  }
  const store = await readJsonStore()
  return store.highScores.filter((s) => {
    if (filter.game && s.game !== filter.game) return false
    if (filter.difficulty && s.difficulty !== filter.difficulty) return false
    return true
  }).length
}

/* ─────────────────────────── SYSTEM EVENTS ─────────────────────────── */

export async function findSystemEvents({ type, limit = 30 } = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 30, 1), 200)
  if (isMongo()) {
    const filter = type ? { type } : {}
    const docs = await SystemEvent.find(filter).sort({ createdAt: -1 }).limit(safeLimit).lean()
    return docs.map(normalizeDoc)
  }

  const cutoff = Date.now() - SEVEN_DAYS_MS
  const store = await readJsonStore()
  return store.systemEvents
    .filter((ev) => {
      if (new Date(ev.createdAt).getTime() < cutoff) return false
      if (type && ev.type !== type) return false
      return true
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, safeLimit)
    .map(normalizeDoc)
}

export async function createSystemEvent(data) {
  if (isMongo()) {
    const created = await SystemEvent.create(data)
    return normalizeDoc(created)
  }

  return mutateJsonStore((store) => {
    const cutoff = Date.now() - SEVEN_DAYS_MS
    store.systemEvents = store.systemEvents.filter(
      (ev) => new Date(ev.createdAt).getTime() >= cutoff
    )
    const created = {
      _id: newId(),
      type: data.type || 'SYSTEM',
      source: data.source || 'system',
      message: String(data.message || '').slice(0, 500),
      metadata: data.metadata || {},
      createdAt: new Date().toISOString(),
    }
    store.systemEvents.push(created)
    // Cap json fallback event log at 500 entries to stay lightweight
    if (store.systemEvents.length > 500) {
      store.systemEvents = store.systemEvents.slice(-500)
    }
    return normalizeDoc(created)
  })
}

export async function countSystemEvents(filter = {}) {
  if (isMongo()) {
    return SystemEvent.countDocuments(filter)
  }
  const list = await findSystemEvents({ type: filter.type, limit: 200 })
  return list.length
}
