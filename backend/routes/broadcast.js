const express = require('express');
const Tournament = require('../models/Tournament');
const fetchOrganizer = require('../middleware/fetchOrganizer');
const fetchTournamentScope = require('../middleware/fetchTournamentScope');
const { publicBroadcastRateLimitMiddleware } = require('../utils/rateLimiter');
const {
  ALLOWED_BROADCAST_SCENES,
  ALLOWED_BROADCAST_THEMES,
  sanitizeBroadcastConfig,
  sanitizeBroadcastSponsors
} = require('../utils/broadcastStats');
const {
  generateStreamToken,
  assertUserCanLiveStreaming,
  ensureBroadcastStreamToken,
  getBroadcastSnapshot
} = require('../services/broadcastService');
const {
  addTournamentSponsor,
  updateTournamentSponsor,
  removeTournamentSponsor
} = require('../services/broadcastSponsorService');
const {
  emitBroadcastConfigUpdate,
  emitBroadcastSponsorsUpdate,
  emitBroadcastAccessUpdated
} = require('../socket/broadcastSocketHandler');

const organizerRouter = express.Router();
const publicRouter = express.Router();

const sendRouteError = (res, error, fallbackMessage) => {
  if (error && [400, 401, 403, 404].includes(error.statusCode)) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.publicMessage || fallbackMessage,
      code: error.code || error.message
    });
  }
  return res.status(500).json({ success: false, message: fallbackMessage });
};

const requireLiveStreamingPlan = async (req, res, next) => {
  try {
    await assertUserCanLiveStreaming(req.user);
    return next();
  } catch (error) {
    return sendRouteError(res, error, 'Live Streaming Studio is not enabled on your current plan.');
  }
};

organizerRouter.use(fetchOrganizer);
organizerRouter.use(fetchTournamentScope);
organizerRouter.use(requireLiveStreamingPlan);

organizerRouter.get('/config', async (req, res) => {
  try {
    const tournamentId = req.tournamentScope.tournamentId;
    const streamToken = await ensureBroadcastStreamToken(tournamentId);
    const tournamentDoc = await Tournament.findById(tournamentId)
      .select('_id isBroadcastEnabled broadcastConfig sponsors')
      .lean();

    if (!tournamentDoc) {
      return res.status(404).json({ success: false, message: 'Tournament not found.' });
    }

    return res.json({
      success: true,
      message: 'Broadcast configuration loaded',
      data: {
        tournamentId: String(tournamentDoc._id),
        isBroadcastEnabled: tournamentDoc.isBroadcastEnabled !== false,
        streamToken,
        broadcastConfig: sanitizeBroadcastConfig(tournamentDoc.broadcastConfig),
        sponsors: sanitizeBroadcastSponsors(tournamentDoc.sponsors)
      }
    });
  } catch (error) {
    console.error('[broadcast] GET /config error:', error?.message || error);
    return sendRouteError(res, error, 'Unable to load broadcast settings.');
  }
});

organizerRouter.put('/config', async (req, res) => {
  try {
    const tournamentId = req.tournamentScope.tournamentId;
    const body = req.body && typeof req.body === 'object' ? req.body : {};

    if (body.themeId !== undefined && !ALLOWED_BROADCAST_THEMES.includes(body.themeId)) {
      return res.status(400).json({ success: false, code: 'INVALID_BROADCAST_THEME', message: 'Unsupported broadcast theme.' });
    }
    if (body.activeScene !== undefined && !ALLOWED_BROADCAST_SCENES.includes(body.activeScene)) {
      return res.status(400).json({ success: false, code: 'INVALID_BROADCAST_SCENE', message: 'Unsupported broadcast scene.' });
    }

    const existing = await Tournament.findById(tournamentId).select('broadcastConfig').lean();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Tournament not found.' });
    }

    const currentConfig = sanitizeBroadcastConfig(existing.broadcastConfig);
    const nextConfig = sanitizeBroadcastConfig({
      ...currentConfig,
      ...(body.themeId !== undefined ? { themeId: body.themeId } : {}),
      ...(body.activeScene !== undefined ? { activeScene: body.activeScene } : {}),
      ...(body.showTicker !== undefined ? { showTicker: Boolean(body.showTicker) } : {}),
      ...(body.showSponsors !== undefined ? { showSponsors: Boolean(body.showSponsors) } : {}),
      ...(body.showLowerThird !== undefined ? { showLowerThird: Boolean(body.showLowerThird) } : {}),
      ...(body.showPoolStats !== undefined ? { showPoolStats: Boolean(body.showPoolStats) } : {}),
      ...(body.sponsorRotationSec !== undefined ? { sponsorRotationSec: body.sponsorRotationSec } : {}),
      version: Math.max(Number(currentConfig.version || 0), Number(body.version || 0)) + 1,
      updatedAtMs: Date.now()
    });

    await Tournament.findByIdAndUpdate(
      tournamentId,
      { $set: { broadcastConfig: nextConfig } },
      { returnDocument: 'after' }
    );

    emitBroadcastConfigUpdate(req.app.get('io'), tournamentId, nextConfig);

    return res.json({
      success: true,
      message: 'Broadcast configuration updated',
      data: { broadcastConfig: nextConfig }
    });
  } catch (error) {
    console.error('[broadcast] PUT /config error:', error?.message || error);
    return sendRouteError(res, error, 'Unable to update broadcast configuration.');
  }
});

organizerRouter.post('/token/regenerate', async (req, res) => {
  try {
    const tournamentId = req.tournamentScope.tournamentId;
    const nextToken = generateStreamToken();

    const updated = await Tournament.findByIdAndUpdate(
      tournamentId,
      { $set: { broadcastStreamToken: nextToken } },
      { returnDocument: 'after' }
    ).select('isBroadcastEnabled').lean();

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Tournament not found.' });
    }

    await emitBroadcastAccessUpdated(req.app.get('io'), tournamentId, {
      enabled: updated.isBroadcastEnabled !== false,
      reason: 'TOKEN_REVOKED'
    });

    return res.json({
      success: true,
      message: 'Broadcast stream URL regenerated. Previous URLs are now revoked.',
      data: { streamToken: nextToken }
    });
  } catch (error) {
    console.error('[broadcast] POST /token/regenerate error:', error?.message || error);
    return sendRouteError(res, error, 'Unable to regenerate stream token.');
  }
});

organizerRouter.patch('/toggle', async (req, res) => {
  try {
    const { isBroadcastEnabled } = req.body || {};
    if (typeof isBroadcastEnabled !== 'boolean') {
      return res.status(400).json({ success: false, message: 'isBroadcastEnabled must be a boolean.' });
    }

    const tournamentId = req.tournamentScope.tournamentId;
    const updated = await Tournament.findByIdAndUpdate(
      tournamentId,
      { $set: { isBroadcastEnabled } },
      { returnDocument: 'after' }
    ).select('isBroadcastEnabled').lean();

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Tournament not found.' });
    }

    await emitBroadcastAccessUpdated(req.app.get('io'), tournamentId, {
      enabled: updated.isBroadcastEnabled !== false,
      reason: updated.isBroadcastEnabled !== false ? 'BROADCAST_ENABLED' : 'BROADCAST_DISABLED'
    });

    return res.json({
      success: true,
      message: 'Broadcast stream access updated',
      data: { isBroadcastEnabled: updated.isBroadcastEnabled !== false }
    });
  } catch (error) {
    console.error('[broadcast] PATCH /toggle error:', error?.message || error);
    return sendRouteError(res, error, 'Unable to toggle broadcast access.');
  }
});

organizerRouter.post('/sponsors', async (req, res) => {
  try {
    const tournamentId = req.tournamentScope.tournamentId;
    const sponsors = await addTournamentSponsor(tournamentId, req.body);
    emitBroadcastSponsorsUpdate(req.app.get('io'), tournamentId, sponsors);
    return res.status(201).json({ success: true, message: 'Sponsor added', data: { sponsors } });
  } catch (error) {
    console.error('[broadcast] POST /sponsors error:', error?.message || error);
    return sendRouteError(res, error, 'Unable to add sponsor.');
  }
});

organizerRouter.put('/sponsors/:sponsorId', async (req, res) => {
  try {
    const tournamentId = req.tournamentScope.tournamentId;
    const sponsors = await updateTournamentSponsor(tournamentId, req.params.sponsorId, req.body);
    emitBroadcastSponsorsUpdate(req.app.get('io'), tournamentId, sponsors);
    return res.json({ success: true, message: 'Sponsor updated', data: { sponsors } });
  } catch (error) {
    console.error('[broadcast] PUT /sponsors error:', error?.message || error);
    return sendRouteError(res, error, 'Unable to update sponsor.');
  }
});

organizerRouter.delete('/sponsors/:sponsorId', async (req, res) => {
  try {
    const tournamentId = req.tournamentScope.tournamentId;
    const sponsors = await removeTournamentSponsor(tournamentId, req.params.sponsorId);
    emitBroadcastSponsorsUpdate(req.app.get('io'), tournamentId, sponsors);
    return res.json({ success: true, message: 'Sponsor removed', data: { sponsors } });
  } catch (error) {
    console.error('[broadcast] DELETE /sponsors error:', error?.message || error);
    return sendRouteError(res, error, 'Unable to remove sponsor.');
  }
});

publicRouter.get('/:tournamentId/snapshot', publicBroadcastRateLimitMiddleware, async (req, res) => {
  try {
    const token = String(req.query?.token || '').trim();
    const snapshot = await getBroadcastSnapshot(req.params.tournamentId, token);
    res.set('Cache-Control', 'no-store');
    return res.json({ success: true, message: 'Broadcast snapshot loaded', data: snapshot });
  } catch (error) {
    if (!error?.statusCode) console.error('[broadcast] Public snapshot error:', error?.message || error);
    return sendRouteError(res, error, 'Unable to load broadcast overlay right now.');
  }
});

module.exports = { organizerRouter, publicRouter };
