const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const frontendSrc = path.resolve(__dirname, '../../Frontend/src');
const readFrontendFile = (relPath) => fs.readFileSync(path.join(frontendSrc, relPath), 'utf8');
const importFrontendModule = (relPath) => import(pathToFileURL(path.join(frontendSrc, relPath)).href);

describe('Projector Broadcast Upgrade — Phase 6: Final Cross-System Audit & Viewport-Fit Regression', () => {
  const allUpgradedFiles = [
    'pages/PublicProjectorScreen.jsx',
    'components/live-screen/LiveAuctionStage.jsx',
    'components/live-screen/PlayerIntroSpotlight.jsx',
    'components/live-screen/SoldUnsoldOverlay.jsx',
    'components/live-screen/BreakViewRenderer.jsx',
    'components/live-screen/BroadcastPrimitives.jsx',
    'components/live-screen/liveScreenConstants.js',
    'components/live-screen/liveStageState.js',
    'components/live-screen/layouts/ClassicStageLayout.jsx',
    'components/live-screen/layouts/SplitStageLayout.jsx',
    'components/live-screen/layouts/SpotlightStageLayout.jsx',
    'components/live-screen/layouts/BroadcastStageLayout.jsx',
    'components/live-screen/break-views/TeamsDashboardBreak.jsx',
    'components/live-screen/break-views/SquadListBreak.jsx',
    'components/live-screen/break-views/TournamentSummaryBreak.jsx',
    'components/live-screen/break-views/TopBiddingsBreak.jsx'
  ];

  test('1. Strict privacy allowlist & zero forbidden colors/glows across ALL 16 upgraded projector files', () => {
    const forbiddenColorOrGlow = /(purple-|indigo-|violet-|blue-[0-9]|cyan-|shadow-\[0_0_)/;
    const forbiddenPrivateFields = [
      'mobile',
      'fatherName',
      'customData',
      'ownerName',
      'remoteUsername',
      'remotePasswordHash',
      'upiQrUrl',
      'upiId',
      'paymentMessage'
    ];
    const forbiddenAdminControls = [
      '/dashboard',
      '/auth',
      'BreakModeManager',
      'SettingsModal',
      'setLayout',
      'setDisplayMode',
      'setPhotoSize',
      'setScreenView',
      'setBreakView'
    ];

    for (const relPath of allUpgradedFiles) {
      const src = readFrontendFile(relPath);
      assert.equal(forbiddenColorOrGlow.test(src), false, `${relPath} must contain zero forbidden color/glow tokens`);
      if (relPath === 'components/live-screen/liveStageState.js') {
        const afterFilter = src.slice(src.indexOf('export const getInitialsLabel'));
        assert.equal(afterFilter.includes('via.placeholder.com'), false, `${relPath} must only reference via.placeholder.com inside isPlaceholderPhotoUrl`);
      } else {
        assert.equal(src.includes('via.placeholder.com'), false, `${relPath} must never use via.placeholder.com`);
      }

      for (const field of forbiddenPrivateFields) {
        assert.equal(src.includes(field), false, `${relPath} must not expose private field "${field}"`);
      }
      for (const control of forbiddenAdminControls) {
        assert.equal(src.includes(control), false, `${relPath} must not expose organizer control "${control}"`);
      }
    }
  });

  test('2. Zero-Control Projector Shell preserves PublicBrandSplash, watermark safe-zone & privacy posture', () => {
    const projectorSrc = readFrontendFile('pages/PublicProjectorScreen.jsx');

    assert.match(projectorSrc, /<PublicBrandSplash/);
    assert.match(projectorSrc, /pointer-events-none select-none/);
    assert.match(projectorSrc, /\/branding\/clm-app-icon-180\.png/);
    assert.match(projectorSrc, /CricLeagueManager/);
    assert.match(projectorSrc, /pb-10 lg:px-5 lg:pt-4 lg:pb-11/);
    assert.equal(/\bExit\b/.test(projectorSrc), false);
  });

  test('3. Viewport-fit guards in TeamsDashboardBreak, SquadListBreak & TournamentSummaryBreak prevent 16:9 clipping', async () => {
    const teamsSrc = readFrontendFile('components/live-screen/break-views/TeamsDashboardBreak.jsx');
    const squadSrc = readFrontendFile('components/live-screen/break-views/SquadListBreak.jsx');
    const summarySrc = readFrontendFile('components/live-screen/break-views/TournamentSummaryBreak.jsx');
    const { computeSingleSectionDensity } = await importFrontendModule('components/live-screen/liveStageState.js');

    // TeamsDashboardBreak uses flex-1 min-h-0 per row & compacts header at >= 11 teams (no bottom #13/#14 clip)
    assert.match(teamsSrc, /isDenseTeams = teamList\.length >= 11/);
    assert.match(teamsSrc, /className=\{`flex-1 min-h-0 grid grid-cols-12 gap-2 items-center/);
    assert.equal(teamsSrc.includes('justify-evenly divide-y'), false, 'Rows must flex-fill cleanly rather than fixed justify-evenly overflow');

    // SquadListBreak distributes rows with min-h-0 cards inside auto-rows-fr single grid
    assert.match(squadSrc, /boughtCount >= 14/);
    assert.match(squadSrc, /className=\{`min-h-0 rounded-xl border/);
    assert.equal(squadSrc.includes('.slice(0, 16)'), false);

    // TournamentSummaryBreak ensures Top Spending Franchise Total Spent never clips at bottom
    assert.match(summarySrc, /flex-1 min-h-0 flex flex-col items-center justify-evenly text-center/);
    assert.match(summarySrc, /leading-none \$\{theme\.mutedText\}`\}>\s*Total Spent/);

    // Compact/dense row density shrinks crests cleanly for 14-20 team tables
    const compact14 = computeSingleSectionDensity(14, 'teams-dashboard');
    assert.equal(compact14.tier, 'compact');
    assert.match(compact14.rowPaddingClass, /py-0\.5/);
    const dense18 = computeSingleSectionDensity(18, 'teams-dashboard');
    assert.equal(dense18.tier, 'dense');
    assert.match(dense18.rowPaddingClass, /py-0/);
  });

  test('4. Phase C responsive helpers handle ultra-long names, 9-digit bids, 20-team grids & 24-player cards', async () => {
    const projectorSrc = readFrontendFile('pages/PublicProjectorScreen.jsx');
    const squadSrc = readFrontendFile('components/live-screen/break-views/SquadListBreak.jsx');
    const teamsSrc = readFrontendFile('components/live-screen/break-views/TeamsDashboardBreak.jsx');
    const summarySrc = readFrontendFile('components/live-screen/break-views/TournamentSummaryBreak.jsx');
    const overlaySrc = readFrontendFile('components/live-screen/SoldUnsoldOverlay.jsx');
    const primitivesSrc = readFrontendFile('components/live-screen/BroadcastPrimitives.jsx');
    const {
      getAdaptiveNameSizeClass,
      getAdaptiveBidSizeClass
    } = await importFrontendModule('components/live-screen/liveStageState.js');

    // Adaptive name sizing steps down cleanly for >20 and >28/30 char names across layouts
    assert.notEqual(
      getAdaptiveNameSizeClass('Aarav'),
      getAdaptiveNameSizeClass('Raghavendra Harshvardhan Singh Rathore')
    );
    assert.notEqual(
      getAdaptiveNameSizeClass('Aarav', 'spotlight'),
      getAdaptiveNameSizeClass('Raghavendra Harshvardhan Singh Rathore', 'spotlight')
    );
    assert.notEqual(
      getAdaptiveNameSizeClass('Short', 'split'),
      getAdaptiveNameSizeClass('Raghavendra Harshvardhan Singh Rathore', 'split')
    );

    // Adaptive bid sizing scales cleanly for 8-digit (1 Cr+) and 9-digit (10 Cr+) amounts
    const normalVerdictBid = getAdaptiveBidSizeClass(2000000, 'verdict');
    const croreTenVerdictBid = getAdaptiveBidSizeClass(145000000, 'verdict');
    assert.notEqual(normalVerdictBid, croreTenVerdictBid);
    assert.match(overlaySrc, /getAdaptiveBidSizeClass\(liveBid, 'verdict'\)/);

    // Header uses multi-line clamp + Standby scales 16/20-team grids cleanly at <=1280px
    assert.match(projectorSrc, /line-clamp-2 \$\{modeTheme\.headingText\}/);
    assert.match(projectorSrc, /xl:grid-cols-7 2xl:grid-cols-10/);

    // SquadListBreak, TeamsDashboardBreak, TournamentSummaryBreak & PlayerAttributePills responsive guards
    assert.match(squadSrc, /flex flex-col justify-between gap-1/);
    assert.match(teamsSrc, /col-span-4 flex items-center gap-2 min-w-0/);
    assert.match(summarySrc, /line-clamp-3 break-words leading-\[1\.15\]/);
    assert.match(primitivesSrc, /-ml-\[18px\]/);
  });
});
