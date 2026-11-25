const express = require('express');
const { getPublicTournamentSnapshot } = require('../services/publicTournamentService');
const { publicHubRateLimitMiddleware } = require('../utils/rateLimiter');

const router = express.Router();

router.get('/:tournamentId/hub', publicHubRateLimitMiddleware, async (req, res) => {
  try {
    const snapshot = await getPublicTournamentSnapshot(req.params.tournamentId);
    res.set('Cache-Control', 'no-store');
    return res.json({
      success: true,
      message: 'Public tournament hub loaded',
      data: snapshot
    });
  } catch (error) {
    if (error && [400, 403, 404].includes(error.statusCode)) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.publicMessage || 'Unable to load public tournament.',
        code: error.code || error.message
      });
    }

    console.error('[publicTournament] Failed to load public hub:', error?.message || error);
    return res.status(500).json({
      success: false,
      message: 'Unable to load public tournament right now.',
      code: 'PUBLIC_HUB_ERROR'
    });
  }
});

module.exports = router;
