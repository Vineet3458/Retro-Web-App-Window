import * as store from '../services/storeService.js'
import { SEED_PORTFOLIO_PROFILE } from '../seed/seedData.js'
import { logSystemEvent } from '../services/telemetryService.js'
import { asyncHandler } from '../middleware/errorHandler.js'

export const getPortfolio = asyncHandler(async (_req, res) => {
  let profile = await store.getPortfolioProfile('main')
  if (!profile) {
    profile = await store.upsertPortfolioProfile('main', SEED_PORTFOLIO_PROFILE)
  }
  res.json({ ok: true, data: { profile } })
})

export const updatePortfolio = asyncHandler(async (req, res) => {
  const allowed = {}
  if (req.body.owner !== undefined) allowed.owner = req.body.owner
  if (req.body.projects !== undefined) allowed.projects = req.body.projects
  if (req.body.skills !== undefined) allowed.skills = req.body.skills

  const profile = await store.upsertPortfolioProfile('main', allowed)

  await logSystemEvent({
    type: 'SYSTEM',
    source: 'portfolioController',
    message: 'Portfolio profile updated via admin API',
    metadata: { slug: 'main' },
  })

  res.json({ ok: true, data: { profile } })
})
