const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const frontendSrc = path.resolve(__dirname, '../../Frontend/src');
const readFrontendFile = (relPath) => fs.readFileSync(path.join(frontendSrc, relPath), 'utf8');

describe('Projector Broadcast Upgrade — Phase 2: Projector Shell, Standby Showcase & Stage 1 Intro', () => {
  test('1. PublicProjectorScreen wires biddingActive, tournament, breakSnapshot, activeBidderTeam, standby showcase & watermark safe-zone', () => {
    const projectorSrc = readFrontendFile('pages/PublicProjectorScreen.jsx');

    // Stream props & wiring
    assert.match(projectorSrc, /biddingActive/);
    assert.match(projectorSrc, /tournament={tournament}/);
    assert.match(projectorSrc, /breakSnapshot={breakSnapshot}/);
    assert.match(projectorSrc, /activeBidderTeam={activeBidderTeam}/);
    assert.match(projectorSrc, /biddingActive={biddingActive}/);
    assert.match(projectorSrc, /playerStatus={playerStatus}/);

    // Header & standby showcase elements
    assert.match(projectorSrc, /deriveLiveStageState/);
    assert.match(projectorSrc, /getAccurateSoldCount/);
    assert.match(projectorSrc, /BroadcastStatusBadge/);
    assert.match(projectorSrc, /TournamentStandbyShowcase/);
    assert.match(projectorSrc, /AUCTION STARTING SOON/);
    assert.match(projectorSrc, /AUCTION STANDBY/);
    assert.match(projectorSrc, /PLAYER INTRO/);
    assert.match(projectorSrc, /Players in Pool/);
    assert.match(projectorSrc, /Purse \/ Team/);
    assert.match(projectorSrc, /Min Squad/);
    assert.match(projectorSrc, /Sold \/ Left/);
    assert.match(projectorSrc, /Franchise Standings & Remaining Purse/);

    // Safe-zone padding for CLM watermark + zero-control & privacy checks
    assert.match(projectorSrc, /pb-10/);
    assert.match(projectorSrc, /lg:pb-11/);
    assert.match(projectorSrc, /pointer-events-none select-none/);
    assert.match(projectorSrc, /\/branding\/clm-app-icon-180\.png/);
    assert.match(projectorSrc, /CricLeagueManager/);
    assert.equal(/\bExit\b/.test(projectorSrc), false);

    for (const forbidden of [
      '/dashboard',
      '/auth',
      'BreakModeManager',
      'SettingsModal',
      'setDisplayMode',
      'setLayout',
      'setPhotoSize',
      'setScreenView',
      'setBreakView',
      'mobile',
      'fatherName',
      'customData',
      'ownerName'
    ]) {
      assert.equal(projectorSrc.includes(forbidden), false, `PublicProjectorScreen must not contain ${forbidden}`);
    }
  });

  test('2. PlayerIntroSpotlight uses BroadcastPlayerPhoto, PlayerAttributePills, CurrencyValue, photoSize & anti-AI matte tokens', () => {
    const introSrc = readFrontendFile('components/live-screen/PlayerIntroSpotlight.jsx');

    assert.match(introSrc, /BroadcastPlayerPhoto/);
    assert.match(introSrc, /PlayerAttributePills/);
    assert.match(introSrc, /CurrencyValue/);
    assert.match(introSrc, /BroadcastStatusBadge/);
    assert.match(introSrc, /getPhotoSizeScale/);
    assert.match(introSrc, /getDisplayTheme/);
    assert.match(introSrc, /introBoxClass/);
    assert.match(introSrc, /ON STAGE • READY FOR BIDDING/);
    assert.match(introSrc, /Opening Base Price/);
    assert.equal(introSrc.includes('via.placeholder.com'), false);
    assert.equal(introSrc.includes('purple'), false);

    for (const forbidden of ['mobile', 'fatherName', 'customData', 'ownerName', 'setLayout', '/dashboard', '/auth']) {
      assert.equal(introSrc.includes(forbidden), false, `PlayerIntroSpotlight must not contain ${forbidden}`);
    }
  });

  test('3. LiveAuctionStage uses deriveLiveStageState to dispatch PlayerIntroSpotlight (Stage 1) vs Stage 2 layouts cleanly', () => {
    const stageSrc = readFrontendFile('components/live-screen/LiveAuctionStage.jsx');

    assert.match(stageSrc, /import PlayerIntroSpotlight from '\.\/PlayerIntroSpotlight'/);
    assert.match(stageSrc, /deriveLiveStageState/);
    assert.match(stageSrc, /if \(stageState\.isIntroStage\)/);
    assert.match(stageSrc, /<PlayerIntroSpotlight/);

    // Preserves Phase C static anchors & Common BID suppression
    assert.match(stageSrc, /layout === 'classic'/);
    assert.match(stageSrc, /layout === 'split'/);
    assert.match(stageSrc, /layout === 'spotlight'/);
    assert.match(stageSrc, /LiveAuctionStage/);
    assert.match(stageSrc, /isAwaitingTeam/);
  });
});
