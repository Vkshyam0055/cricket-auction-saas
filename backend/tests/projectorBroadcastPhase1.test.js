const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const frontendSrc = path.resolve(__dirname, '../../Frontend/src');
const readFrontendFile = (relPath) => fs.readFileSync(path.join(frontendSrc, relPath), 'utf8');
const importFrontendModule = (relPath) => import(pathToFileURL(path.join(frontendSrc, relPath)).href);

describe('Projector Broadcast Upgrade — Phase 1: Design Tokens, Stage State & Break Helpers', () => {
  test('1. DISPLAY_MODES provides anti-AI matte tokens for day/night/projector plus backward-compatible keys', async () => {
    const {
      DISPLAY_MODES,
      PHOTO_SIZE_CLASS,
      PHOTO_SIZE_SCALE,
      getDisplayTheme,
      getPhotoSizeScale,
      formatBroadcastRupees,
      formatBroadcastCompact
    } = await importFrontendModule('components/live-screen/liveScreenConstants.js');

    const legacyKeys = [
      'page',
      'gradient',
      'panel',
      'strongPanel',
      'tableHeader',
      'tableRowHover',
      'tableDivider',
      'mutedText',
      'headingText',
      'bidText',
      'bidderText'
    ];

    for (const mode of ['day', 'night', 'projector']) {
      const theme = DISPLAY_MODES[mode];
      assert.ok(theme, `Missing theme for ${mode}`);
      for (const key of legacyKeys) {
        assert.equal(typeof theme[key], 'string', `${mode}.${key} must remain a string`);
      }
      assert.equal(theme.strongPanel.includes('purple'), false, `${mode} must avoid purple AI borders`);
      assert.equal(theme.gradient.includes('blue-900'), false, `${mode} must avoid blue-900 gradients`);
      assert.equal(typeof theme.bidSurface, 'string');
      assert.equal(typeof theme.leaderSurface, 'string');
      assert.equal(typeof theme.crestBacking, 'string');
      assert.equal(typeof theme.watermark, 'string');
    }

    assert.equal(getDisplayTheme('unknown'), DISPLAY_MODES.night);
    assert.deepEqual(Object.keys(PHOTO_SIZE_CLASS), ['small', 'medium', 'large']);
    assert.deepEqual(Object.keys(PHOTO_SIZE_SCALE), ['small', 'medium', 'large']);
    assert.equal(getPhotoSizeScale('unknown'), PHOTO_SIZE_SCALE.medium);

    assert.equal(formatBroadcastRupees(150000), '₹1,50,000');
    assert.equal(formatBroadcastCompact(15000000), '₹1.50 Cr');
    assert.equal(formatBroadcastCompact(2500000), '₹25 L');
  });

  test('2. deriveLiveStageState drives Stage 1 Intro -> Stage 2 Active transitions and Common BID suppression', async () => {
    const { deriveLiveStageState } = await importFrontendModule('components/live-screen/liveStageState.js');

    const basePlayer = {
      _id: 'p1',
      name: 'Rohan Sharma',
      role: 'Batsman',
      category: 'A',
      age: 24,
      city: 'Jaipur',
      basePrice: 2000
    };

    // Idle (no player)
    const idle = deriveLiveStageState({ currentPlayer: null });
    assert.equal(idle.stagePhase, 'idle');
    assert.equal(idle.isIntroStage, false);
    assert.equal(idle.shouldShowLeadingTeam, false);

    // Next Player loaded (biddingActive false, liveBid === basePrice, no team) -> Stage 1 Intro
    const nextPlayerIntro = deriveLiveStageState({
      currentPlayer: basePlayer,
      liveBid: 2000,
      liveTeam: '',
      isAwaitingTeam: false,
      biddingActive: false,
      playerStatus: 'bidding'
    });
    assert.equal(nextPlayerIntro.stagePhase, 'intro');
    assert.equal(nextPlayerIntro.isIntroStage, true);
    assert.equal(nextPlayerIntro.hasBidActivity, false);
    assert.equal(nextPlayerIntro.shouldShowLeadingTeam, false);

    // Start Bidding clicked (biddingActive true, before opening bid) -> Stage 2 Active
    const startedNoBid = deriveLiveStageState({
      currentPlayer: basePlayer,
      liveBid: 2000,
      liveTeam: '',
      isAwaitingTeam: false,
      biddingActive: true,
      playerStatus: 'bidding'
    });
    assert.equal(startedNoBid.stagePhase, 'active-bidding');
    assert.equal(startedNoBid.isIntroStage, false);
    assert.equal(startedNoBid.isBiddingPausedMidBid, false);
    assert.equal(startedNoBid.shouldShowLeadingTeam, false);

    // Before Start Bidding (biddingPaused: false, before any bid) -> Stage 1 Intro
    const beforeStartIntro = deriveLiveStageState({
      currentPlayer: basePlayer,
      liveBid: 2000,
      liveTeam: '',
      isAwaitingTeam: false,
      biddingActive: false,
      biddingPaused: false,
      playerStatus: 'bidding'
    });
    assert.equal(beforeStartIntro.stagePhase, 'intro');
    assert.equal(beforeStartIntro.isIntroStage, true);
    assert.equal(beforeStartIntro.isOrganizerPausedPreBid, false);
    assert.equal(beforeStartIntro.shouldShowStandby, false);

    // Explicit Organizer Pause after starting bidding but before any bid -> Tournament Overview with AUCTION PAUSED
    const pausedBeforeBid = deriveLiveStageState({
      currentPlayer: basePlayer,
      liveBid: 2000,
      liveTeam: '',
      isAwaitingTeam: false,
      biddingActive: false,
      biddingPaused: true,
      playerStatus: 'bidding',
      isOperatorOnline: true
    });
    assert.equal(pausedBeforeBid.stagePhase, 'paused-standby');
    assert.equal(pausedBeforeBid.isIntroStage, false);
    assert.equal(pausedBeforeBid.isOrganizerPausedPreBid, true);
    assert.equal(pausedBeforeBid.standbyReason, 'paused');
    assert.equal(pausedBeforeBid.shouldShowStandby, true);
    assert.equal(pausedBeforeBid.suppressResultOverlay, true);

    // Resuming bidding after pre-bid pause -> restores active-bidding Stage 2
    const resumedBeforeBid = deriveLiveStageState({
      currentPlayer: basePlayer,
      liveBid: 2000,
      liveTeam: '',
      isAwaitingTeam: false,
      biddingActive: true,
      biddingPaused: false,
      playerStatus: 'bidding',
      isOperatorOnline: true
    });
    assert.equal(resumedBeforeBid.stagePhase, 'active-bidding');
    assert.equal(resumedBeforeBid.shouldShowStandby, false);
    assert.equal(resumedBeforeBid.isOrganizerPausedPreBid, false);

    // Common BID active (isAwaitingTeam: true) -> Stage 2, team strictly suppressed even if stale liveTeam passed
    const commonBidState = deriveLiveStageState({
      currentPlayer: basePlayer,
      liveBid: 2500,
      liveTeam: 'Stale Team Name',
      isAwaitingTeam: true,
      biddingActive: true,
      biddingPaused: false,
      playerStatus: 'bidding'
    });
    assert.equal(commonBidState.stagePhase, 'active-bidding');
    assert.equal(commonBidState.isIntroStage, false);
    assert.equal(commonBidState.hasBidActivity, true);
    assert.equal(commonBidState.shouldShowLeadingTeam, false);

    // Pause Bidding mid-auction after Common BID or Team Bid -> stays on Stage 2 (paused-mid-bid) with PAUSED badge, NEVER snaps back to Intro or Standby
    const pausedMidBid = deriveLiveStageState({
      currentPlayer: basePlayer,
      liveBid: 3000,
      liveTeam: 'Alpha Lions',
      isAwaitingTeam: false,
      biddingActive: false,
      biddingPaused: true,
      playerStatus: 'bidding'
    });
    assert.equal(pausedMidBid.stagePhase, 'paused-mid-bid');
    assert.equal(pausedMidBid.isIntroStage, false);
    assert.equal(pausedMidBid.isOrganizerPausedPreBid, false);
    assert.equal(pausedMidBid.isBiddingPausedMidBid, true);
    assert.equal(pausedMidBid.shouldShowStandby, false);
    assert.equal(pausedMidBid.shouldShowLeadingTeam, true);

    const pausedMidCommonBid = deriveLiveStageState({
      currentPlayer: basePlayer,
      liveBid: 2500,
      liveTeam: '',
      isAwaitingTeam: true,
      biddingActive: false,
      biddingPaused: true,
      playerStatus: 'bidding'
    });
    assert.equal(pausedMidCommonBid.stagePhase, 'paused-mid-bid');
    assert.equal(pausedMidCommonBid.isIntroStage, false);
    assert.equal(pausedMidCommonBid.isBiddingPausedMidBid, true);
    assert.equal(pausedMidCommonBid.shouldShowStandby, false);
    assert.equal(pausedMidCommonBid.shouldShowLeadingTeam, false);

    // SOLD & UNSOLD
    const soldState = deriveLiveStageState({
      currentPlayer: basePlayer,
      liveBid: 5000,
      liveTeam: 'Alpha Lions',
      isAwaitingTeam: false,
      biddingActive: false,
      playerStatus: 'sold'
    });
    assert.equal(soldState.stagePhase, 'sold');
    assert.equal(soldState.isIntroStage, false);
    assert.equal(soldState.shouldShowLeadingTeam, true);

    const unsoldState = deriveLiveStageState({
      currentPlayer: basePlayer,
      liveBid: 2000,
      liveTeam: 'Leaked Team',
      isAwaitingTeam: false,
      biddingActive: false,
      playerStatus: 'unsold'
    });
    assert.equal(unsoldState.stagePhase, 'unsold');
    assert.equal(unsoldState.isIntroStage, false);
    assert.equal(unsoldState.shouldShowLeadingTeam, false);
  });

  test('3. Player metadata helpers sanitize category, age, placeholder URLs, and break helpers exclude Icon from Top Bids', async () => {
    const {
      normalizeDisplayCategory,
      formatPlayerAge,
      getPlayerDisplayMeta,
      getAuctionedSoldPlayers,
      getTopAuctionBiddings,
      getHighestAuctionBid,
      sortSoldChronological,
      getAccurateSoldCount,
      getAccurateAuctionedSoldCount,
      computeSingleSectionDensity
    } = await importFrontendModule('components/live-screen/liveStageState.js');

    // Category suppression
    assert.equal(normalizeDisplayCategory(''), '');
    assert.equal(normalizeDisplayCategory('Uncategorized'), '');
    assert.equal(normalizeDisplayCategory(' uncategorized '), '');
    assert.equal(normalizeDisplayCategory('N/A'), '');
    assert.equal(normalizeDisplayCategory('Marquee'), 'Marquee');

    // Age formatting
    assert.equal(formatPlayerAge(null), null);
    assert.equal(formatPlayerAge(''), null);
    assert.equal(formatPlayerAge(0), null);
    assert.deepEqual(formatPlayerAge(25), { numeric: 25, label: '25 yrs', shortLabel: '25y' });

    // Player display meta treats via.placeholder.com as empty local fallback
    const meta = getPlayerDisplayMeta({
      name: 'Virat Star',
      role: 'Batsman',
      category: 'Uncategorized',
      city: 'Delhi',
      age: 27,
      basePrice: 5000,
      photoUrl: 'https://via.placeholder.com/150',
      isIcon: false
    });
    assert.equal(meta.category, '');
    assert.equal(meta.photoUrl, '');
    assert.equal(meta.initials, 'VS');
    assert.equal(meta.age.label, '27 yrs');

    // Icon players excluded from Top Biddings & Highest Bid, while Squad / Summary retain accurate totals
    const sampleSold = [
      { _id: 'p_icon', name: 'Icon Captain', auctionStatus: 'Icon', isIcon: true, soldPrice: 90000, soldAt: '2026-11-26T09:00:00.000Z' },
      { _id: 'p_sold_flag', name: 'Flagged Icon', auctionStatus: 'Sold', isIcon: true, soldPrice: 85000, soldAt: '2026-11-26T09:30:00.000Z' },
      { _id: 'p1', name: 'Early Buy', auctionStatus: 'Sold', isIcon: false, soldPrice: 12000, soldAt: '2026-11-26T10:00:00.000Z' },
      { _id: 'p2', name: 'Top Auction Buy', auctionStatus: 'Sold', isIcon: false, soldPrice: 45000, soldAt: '2026-11-26T11:00:00.000Z' },
      { _id: 'p3', name: 'Legacy Buy', auctionStatus: 'Sold', isIcon: false, soldPrice: 20000, soldAt: null }
    ];

    const auctioned = getAuctionedSoldPlayers(sampleSold);
    assert.deepEqual(auctioned.map((p) => p._id), ['p1', 'p2', 'p3']);

    const topAuction = getTopAuctionBiddings(sampleSold, 10);
    assert.deepEqual(topAuction.map((p) => p._id), ['p2', 'p3', 'p1']);
    assert.equal(getHighestAuctionBid(sampleSold)?._id, 'p2');

    // Chronological soldAt sorting puts valid newest soldAt ahead of legacy null soldAt
    const chrono = sortSoldChronological(auctioned);
    assert.deepEqual(chrono.map((p) => p._id), ['p2', 'p1', 'p3']);

    // Accurate counts never cap at topBiddings (10)
    assert.equal(getAccurateSoldCount({ summary: { soldPlayers: 28 }, soldPlayers: new Array(10) }), 28);
    assert.equal(getAccurateAuctionedSoldCount({ soldPlayers: sampleSold }), 3);

    // Single-section auto-density tiers scale cleanly
    assert.equal(computeSingleSectionDensity(6, 'squad-list').tier, 'comfortable');
    assert.equal(computeSingleSectionDensity(12, 'squad-list').tier, 'balanced');
    assert.equal(computeSingleSectionDensity(17, 'squad-list').tier, 'compact');
    assert.equal(computeSingleSectionDensity(22, 'squad-list').tier, 'dense');

    assert.equal(computeSingleSectionDensity(8, 'teams-dashboard').tier, 'comfortable');
    assert.equal(computeSingleSectionDensity(12, 'teams-dashboard').tier, 'balanced');
    assert.equal(computeSingleSectionDensity(16, 'teams-dashboard').tier, 'compact');
    assert.equal(computeSingleSectionDensity(20, 'teams-dashboard').tier, 'dense');
  });

  test('4. BroadcastPrimitives.jsx contains adaptive fitMode, face-safe objectPosition, zero via.placeholder.com, and zero organizer controls', () => {
    const primitivesSrc = readFrontendFile('components/live-screen/BroadcastPrimitives.jsx');

    assert.match(primitivesSrc, /export function BroadcastPlayerPhoto/);
    assert.match(primitivesSrc, /export function TeamCrestBadge/);
    assert.match(primitivesSrc, /export function CurrencyValue/);
    assert.match(primitivesSrc, /export function BroadcastStatusBadge/);
    assert.match(primitivesSrc, /export function PlayerAttributePills/);
    assert.match(primitivesSrc, /fitMode = 'auto'/);
    assert.match(primitivesSrc, /objectPosition = '50% 20%'/);
    assert.match(primitivesSrc, /tabular-nums/);
    assert.equal(primitivesSrc.includes('via.placeholder.com'), false);

    for (const forbidden of ['/dashboard', '/auth', 'SettingsModal', 'BreakModeManager', 'setLayout', 'setDisplayMode']) {
      assert.equal(primitivesSrc.includes(forbidden), false, `BroadcastPrimitives must not contain ${forbidden}`);
    }
  });
});
