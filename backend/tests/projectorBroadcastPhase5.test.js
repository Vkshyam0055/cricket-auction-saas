const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const frontendSrc = path.resolve(__dirname, '../../Frontend/src');
const readFrontendFile = (relPath) => fs.readFileSync(path.join(frontendSrc, relPath), 'utf8');
const importFrontendModule = (relPath) => import(pathToFileURL(path.join(frontendSrc, relPath)).href);

describe('Projector Broadcast Upgrade — Phase 5: Modular Matte Break Views', () => {
  const breakFiles = [
    'components/live-screen/BreakViewRenderer.jsx',
    'components/live-screen/break-views/TeamsDashboardBreak.jsx',
    'components/live-screen/break-views/SquadListBreak.jsx',
    'components/live-screen/break-views/TournamentSummaryBreak.jsx',
    'components/live-screen/break-views/TopBiddingsBreak.jsx'
  ];

  test('1. All 4 Break View components & BreakViewRenderer exist with zero AI colors, zero dark traps, zero emojis, and zero admin/private tokens', () => {
    const emojiPattern = /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u;

    const forbiddenStyles = [
      'purple-',
      'indigo-',
      'violet-',
      'blue-',
      'cyan-',
      'slate-',
      'bg-black/',
      'bg-white/10',
      'border-white/20',
      'TEAM_GRADIENTS',
      'shadow-[0_0_',
      'bg-clip-text',
      'text-transparent',
      'via.placeholder.com',
      '_leagueSpentPercent'
    ];

    const forbiddenControlsOrPrivacy = [
      'mobile',
      'fatherName',
      'customData',
      'ownerName',
      '/dashboard',
      '/auth',
      'setBreakView',
      'setDisplayMode',
      'setLayout',
      'setPhotoSize',
      'SettingsModal',
      'BreakModeManager'
    ];

    for (const relPath of breakFiles) {
      const src = readFrontendFile(relPath);
      assert.ok(src.length > 0, `${relPath} must not be empty`);
      assert.equal(emojiPattern.test(src), false, `${relPath} must not contain raw emojis`);

      for (const token of forbiddenStyles) {
        assert.equal(src.includes(token), false, `${relPath} must not contain "${token}"`);
      }
      for (const forbidden of forbiddenControlsOrPrivacy) {
        assert.equal(src.includes(forbidden), false, `${relPath} must not contain "${forbidden}"`);
      }
    }

    const rendererSrc = readFrontendFile('components/live-screen/BreakViewRenderer.jsx');
    assert.match(rendererSrc, /TeamsDashboardBreak/);
    assert.match(rendererSrc, /SquadListBreak/);
    assert.match(rendererSrc, /TournamentSummaryBreak/);
    assert.match(rendererSrc, /TopBiddingsBreak/);
    assert.match(rendererSrc, /breakView === 'squad-list'/);
    assert.match(rendererSrc, /breakView === 'tournament-summary'/);
    assert.match(rendererSrc, /breakView === 'top-biddings'/);

    for (const viewFile of breakFiles.slice(1)) {
      const src = readFrontendFile(viewFile);
      assert.match(src, /BroadcastCanvasBackdrop/, `${viewFile} must use BroadcastCanvasBackdrop`);
      assert.match(src, /CurrencyValue/, `${viewFile} must use CurrencyValue`);
      assert.match(src, /TeamCrestBadge/, `${viewFile} must use TeamCrestBadge`);
      assert.match(src, /getDisplayTheme\(displayMode\)/, `${viewFile} must adapt to day/night/projector`);
    }
  });

  test('2. TeamsDashboardBreak & SquadListBreak render unified single-section auto-scaling layouts with zero 16-player truncation', () => {
    const teamsSrc = readFrontendFile('components/live-screen/break-views/TeamsDashboardBreak.jsx');
    const squadSrc = readFrontendFile('components/live-screen/break-views/SquadListBreak.jsx');

    // Single unified table/section (never col1/col2 side-by-side split or slice(0, 16) cap)
    assert.match(teamsSrc, /computeSingleSectionDensity\(teamList\.length,\s*'teams-dashboard'\)/);
    assert.match(teamsSrc, /tournament\?\.minPlayersPerTeam/);
    assert.equal(teamsSrc.includes('grid-cols-2 gap-2.5'), false, 'TeamsDashboardBreak must not split into two tables');
    assert.equal(teamsSrc.includes('remainingRequiredPlayers + boughtCount'), false);

    assert.match(squadSrc, /computeSingleSectionDensity\(boughtCount,\s*'squad-list'\)/);
    assert.match(squadSrc, /density\.gridColsClass/);
    assert.match(squadSrc, /BroadcastPlayerPhoto/);
    assert.match(squadSrc, /isIconPlayer/);
    assert.match(squadSrc, /ICON/);
    assert.match(squadSrc, /tournament\?\.minPlayersPerTeam/);
    assert.equal(squadSrc.includes('.slice(0, 16)'), false, 'SquadListBreak must NEVER truncate squads at 16');
    assert.equal(squadSrc.includes('col-span-6'), false, 'SquadListBreak must not revert to legacy 3-column layout');
    assert.equal(squadSrc.includes('remainingRequiredPlayers + '), false);
  });

  test('3. TopBiddingsBreak & TournamentSummaryBreak exclude Icon players, fix sold count cap, use chronological sorting & surface leagueSpentPercent', () => {
    const topSrc = readFrontendFile('components/live-screen/break-views/TopBiddingsBreak.jsx');
    const summarySrc = readFrontendFile('components/live-screen/break-views/TournamentSummaryBreak.jsx');
    const projectorSrc = readFrontendFile('pages/PublicProjectorScreen.jsx');

    assert.match(topSrc, /getTopAuctionBiddings/);
    assert.match(topSrc, /getAccurateSoldCount/);
    assert.match(topSrc, /getAccurateAuctionedSoldCount/);
    assert.match(topSrc, /BroadcastPlayerPhoto/);
    assert.match(topSrc, /col-span-2 text-right">Final Bid/);
    assert.equal(topSrc.includes('>Status<'), false, 'TopBiddingsBreak must remove redundant Status column');
    assert.equal(topSrc.includes('topBiddings.length}'), false, 'TopBiddingsBreak must never show topBiddings.length as Total Sold');

    assert.match(summarySrc, /getAuctionedSoldPlayers/);
    assert.match(summarySrc, /getAuctionedAveragePrice/);
    assert.match(summarySrc, /getHighestAuctionBid/);
    assert.match(summarySrc, /sortSoldChronological/);
    assert.match(summarySrc, /getAccurateSoldCount/);
    assert.match(summarySrc, /leagueSpentPercent/);
    assert.match(summarySrc, /BroadcastPlayerPhoto/);
    assert.equal(summarySrc.includes('soldPlayers.slice(-4)'), false, 'TournamentSummaryBreak must sort by soldAt instead of slice(-4)');

    assert.match(projectorSrc, /<BreakViewRenderer/);
    assert.match(projectorSrc, /tournament=\{tournament\}/);
    assert.match(projectorSrc, /players=\{players\}/);
  });

  test('4. Edge cases: 0 teams, 14-20 teams, 20+ squad density tiers, >10 sold counts, Icon exclusion, and teamResolver _id/teamName matching', async () => {
    const {
      computeSingleSectionDensity,
      getAccurateSoldCount,
      getAccurateAuctionedSoldCount,
      getTopAuctionBiddings,
      getHighestAuctionBid,
      sortSoldChronological
    } = await importFrontendModule('components/live-screen/liveStageState.js');
    const { createTeamResolver } = await importFrontendModule('components/live-screen/teamResolver.js');

    // 0 teams & 14-20 teams density checks
    const zeroTeams = computeSingleSectionDensity(0, 'teams-dashboard');
    assert.equal(zeroTeams.tier, 'comfortable');

    const fourteenTeams = computeSingleSectionDensity(14, 'teams-dashboard');
    assert.equal(fourteenTeams.tier, 'compact');

    const twentyTeams = computeSingleSectionDensity(20, 'teams-dashboard');
    assert.equal(twentyTeams.tier, 'dense');

    // 20+ squad players single-section density includes expanded multi-col responsive grid (no truncation)
    const twentyTwoPlayers = computeSingleSectionDensity(22, 'squad-list');
    assert.equal(twentyTwoPlayers.tier, 'dense');
    assert.match(twentyTwoPlayers.gridColsClass, /xl:grid-cols-5/);

    // > 10 sold players (plus Icon players) accurately counted & Icon excluded from Top Bids / Highest Bid / Recently Sold
    const mockSold = [
      { _id: 'ic1', name: 'Icon Skipper', auctionStatus: 'Icon', isIcon: true, soldPrice: 500000, soldAt: '2026-11-26T08:00:00.000Z' },
      ...Array.from({ length: 14 }, (_, i) => ({
        _id: `p${i + 1}`,
        name: `Auction Player ${i + 1}`,
        auctionStatus: 'Sold',
        isIcon: false,
        soldPrice: (i + 1) * 1000,
        soldAt: new Date(Date.UTC(2026, 10, 26, 10, i)).toISOString()
      }))
    ];

    assert.equal(getAccurateSoldCount({ summary: { soldPlayers: 15 }, soldPlayers: mockSold }), 15);
    assert.equal(getAccurateAuctionedSoldCount({ soldPlayers: mockSold }), 14);

    const top10 = getTopAuctionBiddings(mockSold, 10);
    assert.equal(top10.length, 10);
    assert.equal(top10[0]._id, 'p14');
    assert.equal(top10.some((p) => p.isIcon), false);
    assert.equal(getHighestAuctionBid(mockSold)?._id, 'p14');

    const recent = sortSoldChronological(top10).slice(0, 4);
    assert.deepEqual(recent.map((p) => p._id), ['p14', 'p13', 'p12', 'p11']);

    // teamResolver resolves both _id and teamName cleanly for selectedSquadTeam
    const teams = [
      { _id: '65f1a2b3c4d5e6f708091001', teamName: 'Alpha Lions', shortName: 'AL' },
      { _id: '65f1a2b3c4d5e6f708091002', teamName: 'Royal Titans', shortName: 'RT' }
    ];
    const resolver = createTeamResolver(teams);
    assert.equal(resolver.resolveTeam('65f1a2b3c4d5e6f708091002')?.teamName, 'Royal Titans');
    assert.equal(resolver.resolveTeam('alpha lions')?.shortName, 'AL');
  });

  test('5. TournamentSummaryBreak average price excludes Icon players and uses summary.avgPlayerPrice only when raw lists are unavailable', async () => {
    const { getAuctionedAveragePrice } = await importFrontendModule('components/live-screen/liveStageState.js');

    // Case 1: One SOLD player + one ICON player -> excludes ICON & stale summary.avgPlayerPrice
    assert.equal(
      getAuctionedAveragePrice({
        soldPlayers: [
          { _id: 's1', name: 'Auction Star', auctionStatus: 'Sold', isIcon: false, soldPrice: 400000 },
          { _id: 'i1', name: 'Team Icon', auctionStatus: 'Icon', isIcon: true, soldPrice: 900000 }
        ],
        summary: { avgPlayerPrice: 650000 }
      }),
      400000
    );

    // Case 2: Only ICON players -> returns ₹0 even if summary.avgPlayerPrice is non-zero
    assert.equal(
      getAuctionedAveragePrice({
        soldPlayers: [
          { _id: 'i1', name: 'Icon One', auctionStatus: 'Icon', isIcon: true, soldPrice: 500000 }
        ],
        summary: { avgPlayerPrice: 500000 }
      }),
      0
    );
    assert.equal(
      getAuctionedAveragePrice({
        players: [
          { _id: 'i2', name: 'Icon Two', auctionStatus: 'Icon', category: 'Icon', soldPrice: 350000 }
        ],
        summary: { avgPlayerPrice: 350000 }
      }),
      0
    );

    // Case 3: Multiple SOLD players with different prices -> calculates rounded auctioned average
    assert.equal(
      getAuctionedAveragePrice({
        soldPlayers: [
          { _id: 's1', auctionStatus: 'Sold', isIcon: false, soldPrice: 100000 },
          { _id: 's2', auctionStatus: 'Sold', isIcon: false, soldPrice: 250000 },
          { _id: 's3', auctionStatus: 'Sold', isIcon: false, soldPrice: 400000 }
        ],
        summary: { avgPlayerPrice: 999999 }
      }),
      250000
    );
    assert.equal(
      getAuctionedAveragePrice({
        players: [
          { _id: 's4', auctionStatus: 'Sold', isIcon: false, soldPrice: 1000 },
          { _id: 's5', auctionStatus: 'Sold', isIcon: false, soldPrice: 2000 },
          { _id: 's6', auctionStatus: 'Sold', isIcon: false, soldPrice: 2000 }
        ]
      }),
      1667
    );

    // Case 4: Empty / unavailable raw player lists -> falls back to summary.avgPlayerPrice (or 0)
    assert.equal(
      getAuctionedAveragePrice({
        soldPlayers: [],
        players: [],
        summary: { avgPlayerPrice: 175000 }
      }),
      175000
    );
    assert.equal(getAuctionedAveragePrice({}), 0);
  });
});
