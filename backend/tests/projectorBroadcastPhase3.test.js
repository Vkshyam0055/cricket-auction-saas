const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const frontendSrc = path.resolve(__dirname, '../../Frontend/src');
const readFrontendFile = (relPath) => fs.readFileSync(path.join(frontendSrc, relPath), 'utf8');
const importFrontendModule = (relPath) => import(pathToFileURL(path.join(frontendSrc, relPath)).href);

describe('Projector Broadcast Upgrade — Phase 3: Offline Standby, Explicit Pause & 4 Broadcast Stage Layouts', () => {
  test('1. Stage state strictly distinguishes Pre-Bid Intro, Organizer Pause, Mid-Bid Pause, Operator Offline, and Resume', async () => {
    const { deriveLiveStageState } = await importFrontendModule('components/live-screen/liveStageState.js');

    const player = {
      _id: 'p1',
      name: 'Rohan Striker',
      role: 'Batsman',
      category: 'Marquee',
      age: 24,
      city: 'Jaipur',
      basePrice: 2000
    };

    // Scenario 1: Next player loaded, before Start Bidding -> Player Intro
    const preStartIntro = deriveLiveStageState({
      currentPlayer: player,
      liveBid: 2000,
      liveTeam: '',
      isAwaitingTeam: false,
      biddingActive: false,
      biddingPaused: false,
      playerStatus: 'bidding',
      isOperatorOnline: true
    });
    assert.equal(preStartIntro.shouldShowStandby, false);
    assert.equal(preStartIntro.isIntroStage, true);
    assert.equal(preStartIntro.isOrganizerPausedPreBid, false);
    assert.equal(preStartIntro.isOperatorOffline, false);
    assert.equal(preStartIntro.stagePhase, 'intro');

    // Scenario 2: Organizer explicitly pauses after starting bidding but before first bid -> Tournament Overview with AUCTION PAUSED
    const preBidOrganizerPause = deriveLiveStageState({
      currentPlayer: player,
      liveBid: 2000,
      liveTeam: '',
      isAwaitingTeam: false,
      biddingActive: false,
      biddingPaused: true,
      playerStatus: 'bidding',
      isOperatorOnline: true
    });
    assert.equal(preBidOrganizerPause.shouldShowStandby, true);
    assert.equal(preBidOrganizerPause.suppressResultOverlay, true);
    assert.equal(preBidOrganizerPause.isIntroStage, false);
    assert.equal(preBidOrganizerPause.isOrganizerPausedPreBid, true);
    assert.equal(preBidOrganizerPause.isOperatorOffline, false);
    assert.equal(preBidOrganizerPause.standbyReason, 'paused');
    assert.equal(preBidOrganizerPause.stagePhase, 'paused-standby');

    // Scenario 3: Organizer pauses after at least one bid -> Stage 2 with PAUSED badge
    const organizerPausedMidBid = deriveLiveStageState({
      currentPlayer: player,
      liveBid: 5000,
      liveTeam: 'Alpha Lions',
      isAwaitingTeam: false,
      biddingActive: false,
      biddingPaused: true,
      playerStatus: 'bidding',
      isOperatorOnline: true
    });
    assert.equal(organizerPausedMidBid.shouldShowStandby, false);
    assert.equal(organizerPausedMidBid.suppressResultOverlay, false);
    assert.equal(organizerPausedMidBid.isBiddingPausedMidBid, true);
    assert.equal(organizerPausedMidBid.isOrganizerPausedPreBid, false);
    assert.equal(organizerPausedMidBid.isOperatorOffline, false);
    assert.equal(organizerPausedMidBid.stagePhase, 'paused-mid-bid');
    assert.equal(organizerPausedMidBid.shouldShowLeadingTeam, true);

    // Scenario 4: Operator goes offline -> Standby with distinct OPERATOR OFFLINE indicator (pre-bid, mid-bid, Common BID & verdicts)
    const offlineIntro = deriveLiveStageState({
      currentPlayer: player,
      liveBid: 2000,
      liveTeam: '',
      isAwaitingTeam: false,
      biddingActive: false,
      biddingPaused: false,
      playerStatus: 'bidding',
      isOperatorOnline: false
    });
    assert.equal(offlineIntro.shouldShowStandby, true);
    assert.equal(offlineIntro.suppressResultOverlay, true);
    assert.equal(offlineIntro.isOperatorOffline, true);
    assert.equal(offlineIntro.standbyReason, 'offline');
    assert.equal(offlineIntro.isIntroStage, false);
    assert.equal(offlineIntro.stagePhase, 'idle');

    const offlineMidBid = deriveLiveStageState({
      currentPlayer: player,
      liveBid: 5000,
      liveTeam: 'Alpha Lions',
      isAwaitingTeam: false,
      biddingActive: false,
      biddingPaused: false,
      playerStatus: 'bidding',
      isOperatorOnline: false
    });
    assert.equal(offlineMidBid.shouldShowStandby, true);
    assert.equal(offlineMidBid.suppressResultOverlay, true);
    assert.equal(offlineMidBid.isOperatorOffline, true);
    assert.equal(offlineMidBid.standbyReason, 'offline');
    assert.equal(offlineMidBid.isBiddingPausedMidBid, false);
    assert.equal(offlineMidBid.shouldShowLeadingTeam, false);
    assert.equal(offlineMidBid.stagePhase, 'idle');

    const offlineMidCommonBid = deriveLiveStageState({
      currentPlayer: player,
      liveBid: 3000,
      liveTeam: '',
      isAwaitingTeam: true,
      biddingActive: false,
      biddingPaused: false,
      playerStatus: 'bidding',
      isOperatorOnline: false
    });
    assert.equal(offlineMidCommonBid.shouldShowStandby, true);
    assert.equal(offlineMidCommonBid.isOperatorOffline, true);
    assert.equal(offlineMidCommonBid.standbyReason, 'offline');
    assert.equal(offlineMidCommonBid.shouldShowLeadingTeam, false);

    const offlineSold = deriveLiveStageState({
      currentPlayer: player,
      liveBid: 8000,
      liveTeam: 'Alpha Lions',
      isAwaitingTeam: false,
      biddingActive: false,
      playerStatus: 'sold',
      isOperatorOnline: false
    });
    assert.equal(offlineSold.shouldShowStandby, true);
    assert.equal(offlineSold.suppressResultOverlay, true);
    assert.equal(offlineSold.isOperatorOffline, true);
    assert.equal(offlineSold.standbyReason, 'offline');
    assert.equal(offlineSold.shouldShowLeadingTeam, false);

    const offlineUnsold = deriveLiveStageState({
      currentPlayer: player,
      liveBid: 2000,
      liveTeam: '',
      isAwaitingTeam: false,
      biddingActive: false,
      playerStatus: 'unsold',
      isOperatorOnline: false
    });
    assert.equal(offlineUnsold.shouldShowStandby, true);
    assert.equal(offlineUnsold.suppressResultOverlay, true);
    assert.equal(offlineUnsold.isOperatorOffline, true);

    // Scenario 5: Resuming bidding restores active Stage 2 cleanly (both pre-bid and mid-bid)
    const resumedActivePreBid = deriveLiveStageState({
      currentPlayer: player,
      liveBid: 2000,
      liveTeam: '',
      isAwaitingTeam: false,
      biddingActive: true,
      biddingPaused: false,
      playerStatus: 'bidding',
      isOperatorOnline: true
    });
    assert.equal(resumedActivePreBid.shouldShowStandby, false);
    assert.equal(resumedActivePreBid.isOrganizerPausedPreBid, false);
    assert.equal(resumedActivePreBid.stagePhase, 'active-bidding');

    const resumedActiveMidBid = deriveLiveStageState({
      currentPlayer: player,
      liveBid: 5000,
      liveTeam: 'Alpha Lions',
      isAwaitingTeam: false,
      biddingActive: true,
      biddingPaused: false,
      playerStatus: 'bidding',
      isOperatorOnline: true
    });
    assert.equal(resumedActiveMidBid.shouldShowStandby, false);
    assert.equal(resumedActiveMidBid.isBiddingPausedMidBid, false);
    assert.equal(resumedActiveMidBid.stagePhase, 'active-bidding');
    assert.equal(resumedActiveMidBid.shouldShowLeadingTeam, true);
  });

  test('2. resolveLeadingTeamDisplay suppresses team during Common BID and resolves purse/squad when leading', async () => {
    const { resolveLeadingTeamDisplay } = await importFrontendModule('components/live-screen/liveStageState.js');

    const team = {
      _id: 't1',
      teamName: 'Royal Strikers',
      shortName: 'RS',
      logoUrl: 'https://cdn.example/rs.png',
      remainingPurse: 4200000,
      squadCount: 6
    };

    const suppressed = resolveLeadingTeamDisplay({
      shouldShowLeadingTeam: false,
      activeBidderTeam: team,
      activeBidderFullName: 'Royal Strikers',
      liveTeam: 'Royal Strikers',
      tournament: { minPlayersPerTeam: 15 }
    });
    assert.equal(suppressed, null);

    const visible = resolveLeadingTeamDisplay({
      shouldShowLeadingTeam: true,
      activeBidderTeam: team,
      activeBidderFullName: 'Royal Strikers',
      activeBidderShortName: 'RS',
      activeBidderLogo: 'https://cdn.example/rs.png',
      liveTeam: 'Royal Strikers',
      breakSnapshot: { squadsByTeam: { t1: [{ _id: 'p1' }, { _id: 'p2' }, { _id: 'p3' }] } },
      tournament: { minPlayersPerTeam: 15 }
    });
    assert.deepEqual(visible, {
      fullName: 'Royal Strikers',
      shortName: 'RS',
      logoUrl: 'https://cdn.example/rs.png',
      remainingPurse: 4200000,
      squadCount: 3,
      minSquad: 15
    });
  });

  test('3. PublicProjectorScreen wires Option A isOperatorOnline standby/overlay suppression & keeps BreakView independent', () => {
    const projectorSrc = readFrontendFile('pages/PublicProjectorScreen.jsx');

    assert.match(projectorSrc, /isOperatorOnline/);
    assert.match(projectorSrc, /stageState\.shouldShowStandby/);
    assert.match(projectorSrc, /stageState\.suppressResultOverlay/);
    assert.match(projectorSrc, /screenView === 'break'/);
    assert.match(projectorSrc, /<BreakViewRenderer/);
  });

  test('4. All 4 Stage 2 layouts follow anti-AI contrast rules, photoSize scaling, and Common BID suppression', () => {
    const layoutFiles = [
      'components/live-screen/layouts/ClassicStageLayout.jsx',
      'components/live-screen/layouts/SplitStageLayout.jsx',
      'components/live-screen/layouts/SpotlightStageLayout.jsx',
      'components/live-screen/layouts/BroadcastStageLayout.jsx'
    ];

    const forbiddenFallbacks = [
      'Waiting for Opening Bid',
      'Awaiting First Bid',
      'Awaiting Team',
      'Unassigned Bid',
      'No Active Bidder',
      'Waiting for Bids',
      'No Bids',
      'Category A'
    ];

    const forbiddenDarkTraps = [
      'bg-black/',
      'bg-white/10',
      'border-white/20',
      'text-slate-300',
      'bg-slate-950/60',
      'via.placeholder.com',
      'purple'
    ];

    const forbiddenPrivacyOrControl = [
      'mobile',
      'fatherName',
      'customData',
      'ownerName',
      '/dashboard',
      '/auth',
      'setLayout',
      'setDisplayMode',
      'SettingsModal',
      'BreakModeManager'
    ];

    for (const relPath of layoutFiles) {
      const src = readFrontendFile(relPath);
      assert.match(src, /BroadcastPlayerPhoto/, `${relPath} must use BroadcastPlayerPhoto`);
      assert.match(src, /BroadcastCanvasBackdrop/, `${relPath} must use BroadcastCanvasBackdrop`);
      if (relPath.endsWith('SpotlightStageLayout.jsx')) {
        assert.equal(src.includes('BottomTeamsPurseStrip'), false, `${relPath} must omit BottomTeamsPurseStrip`);
      } else {
        assert.match(src, /BottomTeamsPurseStrip/, `${relPath} must use BottomTeamsPurseStrip`);
      }
      assert.match(src, /CurrencyValue/, `${relPath} must use CurrencyValue`);
      assert.match(src, /LeadingTeamPanel/, `${relPath} must use LeadingTeamPanel`);
      assert.match(src, /getPhotoSizeScale/, `${relPath} must apply photoSize scale`);
      assert.match(src, /animateOnChange/, `${relPath} must animate bid changes cleanly`);
      assert.match(src, /isAwaitingTeam/, `${relPath} must respect isAwaitingTeam`);

      for (const phrase of forbiddenFallbacks) {
        assert.equal(src.includes(phrase), false, `${relPath} must not contain "${phrase}"`);
      }
      for (const trap of forbiddenDarkTraps) {
        assert.equal(src.includes(trap), false, `${relPath} must not contain dark trap / AI token "${trap}"`);
      }
      for (const forbiddenColor of ['purple-', 'indigo-', 'violet-', 'blue-9']) {
        assert.equal(src.includes(forbiddenColor), false, `${relPath} must not contain "${forbiddenColor}"`);
      }
      for (const forbidden of forbiddenPrivacyOrControl) {
        assert.equal(src.includes(forbidden), false, `${relPath} must not contain "${forbidden}"`);
      }
    }

    const stageSrc = readFrontendFile('components/live-screen/LiveAuctionStage.jsx');
    assert.match(stageSrc, /ClassicStageLayout/);
    assert.match(stageSrc, /SplitStageLayout/);
    assert.match(stageSrc, /SpotlightStageLayout/);
    assert.match(stageSrc, /BroadcastStageLayout/);
    assert.match(stageSrc, /resolveLeadingTeamDisplay/);
    assert.match(stageSrc, /layout === 'classic'/);
    assert.match(stageSrc, /layout === 'split'/);
    assert.match(stageSrc, /layout === 'spotlight'/);
    assert.match(stageSrc, /LiveAuctionStage/);
    assert.match(stageSrc, /isAwaitingTeam/);
    assert.match(stageSrc, /teams/);
  });

  test('5. Phase 3B: Pure neutral matte palette (zero dark-blue/navy/purple), geometric backdrops, borderless typography & Round Arena', () => {
    const constantsSrc = readFrontendFile('components/live-screen/liveScreenConstants.js');
    const primitivesSrc = readFrontendFile('components/live-screen/BroadcastPrimitives.jsx');
    const introSrc = readFrontendFile('components/live-screen/PlayerIntroSpotlight.jsx');
    const spotlightSrc = readFrontendFile('components/live-screen/layouts/SpotlightStageLayout.jsx');
    const projectorSrc = readFrontendFile('pages/PublicProjectorScreen.jsx');

    // Neutral matte carbon/daylight/projector tokens with zero blue/purple/indigo/violet AI tokens
    for (const badColor of ['purple-', 'indigo-', 'violet-', 'blue-9', 'blue-8', 'slate-']) {
      assert.equal(constantsSrc.includes(badColor), false, `liveScreenConstants.js must not contain "${badColor}"`);
      assert.equal(introSrc.includes(badColor), false, `PlayerIntroSpotlight.jsx must not contain "${badColor}"`);
      assert.equal(primitivesSrc.includes(badColor), false, `BroadcastPrimitives.jsx must not contain "${badColor}"`);
    }
    assert.match(constantsSrc, /#0A0C0F/);
    assert.match(constantsSrc, /#12151B/);
    assert.match(constantsSrc, /#181C24/);
    assert.match(constantsSrc, /#262B36/);
    assert.match(constantsSrc, /#F5F7FA/);
    assert.match(constantsSrc, /arenaCircleClass/);

    // BroadcastCanvasBackdrop & BottomTeamsPurseStrip primitives + borderless inline meta
    assert.match(primitivesSrc, /export function BroadcastCanvasBackdrop/);
    assert.match(primitivesSrc, /variant === 'dots'/);
    assert.match(primitivesSrc, /variant === 'cubics'/);
    assert.match(primitivesSrc, /variant === 'grid'/);
    assert.match(primitivesSrc, /variant === 'beams'/);
    assert.match(primitivesSrc, /export function BottomTeamsPurseStrip/);
    assert.match(primitivesSrc, /variant = 'inline'/);

    // Stage 1 PlayerIntroSpotlight open canvas without outer wrapper card or boxed Base Price
    assert.match(introSrc, /BroadcastCanvasBackdrop/);
    assert.match(introSrc, /variant="cubics"/);
    assert.match(introSrc, /variant="inline"/);
    assert.equal(introSrc.includes('rounded-3xl border shadow-xl'), false);

    // Circular Round Arena in SpotlightStageLayout (keeping 'spotlight' key intact)
    assert.match(spotlightSrc, /BroadcastCanvasBackdrop/);
    assert.match(spotlightSrc, /variant="beams"/);
    assert.match(spotlightSrc, /showArenaRings/);
    assert.match(spotlightSrc, /ArenaTeamMedallion/);
    assert.match(spotlightSrc, /roundedClass="rounded-full"/);
    assert.match(spotlightSrc, /arenaCircleClass/);
    assert.equal(spotlightSrc.includes('BottomTeamsPurseStrip'), false);

    // PublicProjectorScreen passes live teams array to LiveAuctionStage
    assert.match(projectorSrc, /teams=\{teams\}/);
  });

  test('6. Phase 3C: Box-free bid/team typography, bolder dots, single-line purse ticker & Round Arena overlap fix', () => {
    const constantsSrc = readFrontendFile('components/live-screen/liveScreenConstants.js');
    const primitivesSrc = readFrontendFile('components/live-screen/BroadcastPrimitives.jsx');
    const introSrc = readFrontendFile('components/live-screen/PlayerIntroSpotlight.jsx');
    const classicSrc = readFrontendFile('components/live-screen/layouts/ClassicStageLayout.jsx');
    const splitSrc = readFrontendFile('components/live-screen/layouts/SplitStageLayout.jsx');
    const spotlightSrc = readFrontendFile('components/live-screen/layouts/SpotlightStageLayout.jsx');
    const broadcastSrc = readFrontendFile('components/live-screen/layouts/BroadcastStageLayout.jsx');
    const stageSrc = readFrontendFile('components/live-screen/LiveAuctionStage.jsx');
    const projectorSrc = readFrontendFile('pages/PublicProjectorScreen.jsx');

    // Stronger geometric backdrop visibility
    assert.match(primitivesSrc, /r="2\.2"/);
    assert.match(primitivesSrc, /width="28"/);
    assert.match(constantsSrc, /patternOpacity:\s*0\.13/);

    // Box-free LeadingTeamPanel & icon fallback preventing shortName duplication
    assert.match(primitivesSrc, /fallbackMode = 'text'/);
    assert.match(primitivesSrc, /fallbackMode === 'icon'/);
    assert.match(primitivesSrc, /border-l-4 border-\[#D99B26\]/);
    const leadingPanelBlock = primitivesSrc.slice(
      primitivesSrc.indexOf('export function LeadingTeamPanel'),
      primitivesSrc.indexOf('const isTeamLeadingMatch')
    );
    assert.equal(leadingPanelBlock.includes('rounded-2xl border'), false, 'LeadingTeamPanel must be box-free');

    // BottomTeamsPurseStrip: fixed-slot single horizontal row & single shortLabel render (via fallbackMode="icon")
    const stripBlock = primitivesSrc.slice(
      primitivesSrc.indexOf('export function BottomTeamsPurseStrip'),
      primitivesSrc.indexOf('const STATUS_ICON_MAP')
    );
    assert.match(stripBlock, /slotCount/);
    assert.match(stripBlock, /gridTemplateColumns/);
    assert.match(stripBlock, /flex-nowrap/);
    assert.match(stripBlock, /fallbackMode="icon"/);
    assert.equal(stripBlock.includes('auto-cols-fr'), false, 'BottomTeamsPurseStrip must not stretch sparse last pages with auto-cols-fr');
    assert.equal(stripBlock.includes('grid-cols-4'), false, 'BottomTeamsPurseStrip must not wrap into multi-row grid');

    // Box-free bid/base-price typography & zero redundant LIVE BIDDING / duplicate pool counters
    for (const src of [classicSrc, splitSrc, spotlightSrc, broadcastSrc]) {
      assert.equal(src.includes('rounded-2xl border-2'), false, 'Layouts must not box Current Highest Bid');
      assert.equal(src.includes('rounded-3xl border-2'), false, 'Layouts must not box Current Highest Bid');
      assert.equal(src.includes('LIVE BIDDING'), false, 'Layouts must not repeat header LIVE BIDDING pill');
    }
    assert.equal(classicSrc.includes('poolSummary'), false);
    assert.equal(broadcastSrc.includes('poolSummary'), false);
    assert.equal(introSrc.includes('Opening Base Price'), true);

    // Spotlight (Round Arena): removes BottomTeamsPurseStrip & allocates wide lg:col-span-6 right zone
    assert.equal(spotlightSrc.includes('BottomTeamsPurseStrip'), false);
    assert.match(spotlightSrc, /lg:col-span-6/);
    assert.match(spotlightSrc, /fallbackMode="crest"/);

    // Zero forbidden color tokens across the entire upgraded live-screen UI
    const inspectedFiles = [
      constantsSrc,
      primitivesSrc,
      introSrc,
      classicSrc,
      splitSrc,
      spotlightSrc,
      broadcastSrc,
      stageSrc,
      projectorSrc
    ];
    for (const fileSrc of inspectedFiles) {
      assert.equal(/(purple-|indigo-|violet-|blue-[0-9])/.test(fileSrc), false);
    }
  });
});
