import * as store from './storeService.js'
import { inferFileMetadata } from './vfsService.js'
import { logSystemEvent } from './telemetryService.js'
import {
  SEED_VFS_TREE,
  SEED_PORTFOLIO_PROFILE,
  SEED_OS_SETTINGS,
  SEED_HIGH_SCORES,
  SEED_MESSAGES,
} from '../seed/seedData.js'

async function seedVfsNodeRecursive(spec, parentId = null) {
  let node = await store.findVfsNodeByPath(spec.path, { includeTrashed: true })
  let createdCount = 0

  if (!node) {
    const meta = inferFileMetadata(spec.name, spec.type, spec.icon, spec.mimeType)
    node = await store.createVfsNode({
      name: spec.name,
      type: spec.type,
      parentId,
      path: spec.path,
      mimeType: meta.mimeType,
      extension: meta.extension,
      content: spec.content ?? '',
      icon: meta.icon,
      isSystem: Boolean(spec.isSystem),
      isTrashed: false,
      createdBy: 'seed',
    })
    createdCount += 1
  }

  if (Array.isArray(spec.children) && spec.children.length > 0) {
    for (const childSpec of spec.children) {
      createdCount += await seedVfsNodeRecursive(childSpec, node._id)
    }
  }

  return createdCount
}

/**
 * Idempotently seed all collections if missing/empty.
 */
export async function seedIfEmpty({ force = false } = {}) {
  const summary = {
    vfsCreated: 0,
    portfolioSeeded: false,
    settingsSeeded: false,
    scoresCreated: 0,
    messagesCreated: 0,
  }

  // 1. Seed VFS nodes idempotently (creates only missing paths)
  summary.vfsCreated = await seedVfsNodeRecursive(SEED_VFS_TREE, null)

  // 2. PortfolioProfile
  const existingPortfolio = await store.getPortfolioProfile('main')
  if (!existingPortfolio || force) {
    await store.upsertPortfolioProfile('main', SEED_PORTFOLIO_PROFILE)
    summary.portfolioSeeded = true
  }

  // 3. OsSettings
  const existingSettings = await store.getOsSettings('default')
  if (!existingSettings || force) {
    await store.upsertOsSettings('default', SEED_OS_SETTINGS)
    summary.settingsSeeded = true
  }

  // 4. HighScores (only when collection is empty)
  const scoreCount = await store.countHighScores()
  if (scoreCount === 0) {
    for (const score of SEED_HIGH_SCORES) {
      await store.createHighScore(score)
      summary.scoresCreated += 1
    }
  }

  // 5. Initial Guestbook & Welcome Inbox Message (only when collection is empty)
  const msgCount = await store.countMessages()
  if (msgCount === 0) {
    for (const msg of SEED_MESSAGES) {
      await store.createMessage(msg)
      summary.messagesCreated += 1
    }
  }

  if (
    summary.vfsCreated > 0 ||
    summary.portfolioSeeded ||
    summary.settingsSeeded ||
    summary.scoresCreated > 0 ||
    summary.messagesCreated > 0
  ) {
    await logSystemEvent({
      type: 'BOOT',
      source: 'seedService',
      message: `PixelOS 98 seed initialized (${summary.vfsCreated} VFS nodes, ${summary.scoresCreated} scores, ${summary.messagesCreated} messages)`,
      metadata: summary,
    })
  }

  return summary
}
