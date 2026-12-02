import * as store from '../services/storeService.js'
import { SEED_OS_SETTINGS } from '../seed/seedData.js'
import { emitSocket, logSystemEvent } from '../services/telemetryService.js'
import { SOCKET_EVENTS } from '../sockets/events.js'
import { asyncHandler } from '../middleware/errorHandler.js'

const ALLOWED_KEYS = [
  'wallpaperId',
  'theme',
  'crtScanlines',
  'animations',
  'soundEnabled',
  'soundScheme',
  'skipBoot',
  'desktopIconSize',
]

export const getSettings = asyncHandler(async (_req, res) => {
  let settings = await store.getOsSettings('default')
  if (!settings) {
    settings = await store.upsertOsSettings('default', SEED_OS_SETTINGS)
  }
  res.json({ ok: true, data: { settings } })
})

export const updateSettings = asyncHandler(async (req, res) => {
  const patch = {}
  for (const key of ALLOWED_KEYS) {
    if (req.body[key] !== undefined) {
      patch[key] = req.body[key]
    }
  }

  const settings = await store.upsertOsSettings('default', patch)
  emitSocket(SOCKET_EVENTS.SETTINGS_UPDATED, { settings })

  await logSystemEvent({
    type: 'SETTINGS_UPDATE',
    source: 'settingsController',
    message: `Updated OS settings (${Object.keys(patch).join(', ') || 'no-op'})`,
    metadata: { keys: Object.keys(patch), theme: settings.theme, wallpaperId: settings.wallpaperId },
  })

  res.json({ ok: true, data: { settings } })
})

export const resetSettings = asyncHandler(async (_req, res) => {
  const settings = await store.resetOsSettings('default', SEED_OS_SETTINGS)
  emitSocket(SOCKET_EVENTS.SETTINGS_UPDATED, { settings })

  await logSystemEvent({
    type: 'SETTINGS_UPDATE',
    source: 'settingsController',
    message: 'Reset OS settings to factory Win98 defaults',
    metadata: { profileKey: 'default' },
  })

  res.json({ ok: true, data: { settings } })
})
