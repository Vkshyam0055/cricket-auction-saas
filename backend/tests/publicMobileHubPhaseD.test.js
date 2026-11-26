const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const frontendSrc = path.resolve(__dirname, '../../Frontend/src');
const readFrontendFile = (relPath) => fs.readFileSync(path.join(frontendSrc, relPath), 'utf8');
const importFrontendModule = (relPath) => import(pathToFileURL(path.join(frontendSrc, relPath)).href);

describe('Phase D: Mobile Public Hub (/tournament/:tournamentId) & Dashboard 2-Option Live Screen Modal', () => {
  describe('1. publicHubUtils.js Pure Helpers', () => {
    test('1A. Currency formatting, tournament phase derivation, and player filtering work accurately', async () => {
      const {
        formatRupees,
        formatCompactCurrency,
        deriveTournamentPhase,
        getPlayerStatusCounts,
        extractUniqueRoles,
        filterPublicPlayers,
        getTeamSquadPlayers,
        getTopBids,
        getRecentlySoldPlayers,
        getRecentlyBidPlayers
      } = await importFrontendModule('components/public-hub/publicHubUtils.js');
      const { applySoldPlayerUpdate, applyUnsoldPlayerUpdate } = await importFrontendModule('utils/publicAuctionStreamState.js');

      assert.equal(formatRupees(50000), '₹50,000');
      assert.equal(formatCompactCurrency(0), '₹0');
      assert.equal(formatCompactCurrency(15000000), '₹1.50 Cr');
      assert.equal(formatCompactCurrency(2500000), '₹25 L');

      const samplePlayers = [
        {
          _id: 'p1',
          name: 'Virat Sharma',
          age: 26,
          city: 'Jaipur',
          role: 'Batsman',
          category: 'A+',
          basePrice: 5000,
          auctionStatus: 'Sold',
          isIcon: false,
          soldPrice: 25000,
          soldTo: { _id: 't1', teamName: 'Royal Challengers', shortName: 'RCB' }
        },
        {
          _id: 'p2',
          name: 'Arjun Patel',
          age: 29,
          city: 'Surat',
          role: 'All-Rounder',
          category: 'Icon',
          basePrice: 10000,
          auctionStatus: 'Icon',
          isIcon: true,
          soldPrice: 50000,
          soldTo: { _id: 't1', teamName: 'Royal Challengers', shortName: 'RCB' }
        },
        {
          _id: 'p3',
          name: 'Mohit Rao',
          age: 22,
          city: 'Indore',
          role: 'Bowler',
          category: 'B',
          basePrice: 2000,
          auctionStatus: 'Unsold',
          isIcon: false,
          soldPrice: 0,
          soldTo: null
        },
        {
          _id: 'p4',
          name: 'Karan Verma',
          age: 24,
          city: 'Bhopal',
          role: 'Bowler',
          category: 'A',
          basePrice: 3000,
          auctionStatus: 'ReadyForAuction',
          isIcon: false,
          soldPrice: 0,
          soldTo: null
        }
      ];

      // Stale ₹0 / unbid activePlayer with Control Panel offline does NOT mark Pre-Auction or Paused as LIVE
      assert.equal(
        deriveTournamentPhase({
          currentPlayer: samplePlayers[3],
          liveBid: 0,
          biddingActive: false,
          isOperatorOnline: false,
          hasLiveActivityInSession: false,
          screenView: 'live',
          summary: { soldPlayers: 0, unsoldPlayers: 0, readyForAuction: 4 },
          players: [samplePlayers[3]]
        }),
        'pre-auction'
      );
      assert.equal(
        deriveTournamentPhase({
          currentPlayer: samplePlayers[3],
          liveBid: 3000, // equals basePrice, zero bidder
          biddingActive: false,
          isOperatorOnline: false,
          hasLiveActivityInSession: false,
          screenView: 'live',
          summary: { soldPlayers: 2, unsoldPlayers: 1, readyForAuction: 1 },
          players: samplePlayers
        }),
        'paused'
      );

      // Genuine live session (operator online or bidding active or active bid > basePrice) derives 'live' / 'break'
      assert.equal(
        deriveTournamentPhase({
          currentPlayer: samplePlayers[3],
          liveBid: 0,
          isOperatorOnline: true,
          screenView: 'live',
          players: samplePlayers
        }),
        'live'
      );
      assert.equal(
        deriveTournamentPhase({
          currentPlayer: samplePlayers[3],
          biddingActive: true,
          screenView: 'live',
          players: samplePlayers
        }),
        'live'
      );
      assert.equal(
        deriveTournamentPhase({
          currentPlayer: samplePlayers[3],
          isOperatorOnline: true,
          screenView: 'break',
          players: samplePlayers
        }),
        'break'
      );
      assert.equal(
        deriveTournamentPhase({
          currentPlayer: null,
          screenView: 'live',
          summary: { soldPlayers: 2, unsoldPlayers: 1, readyForAuction: 0 },
          players: samplePlayers.slice(0, 3)
        }),
        'completed'
      );
      assert.equal(
        deriveTournamentPhase({
          currentPlayer: null,
          isOperatorOnline: true,
          screenView: 'live',
          summary: { soldPlayers: 2, unsoldPlayers: 1, readyForAuction: 1 },
          players: samplePlayers
        }),
        'paused'
      );

      // Leftover finalized SOLD / UNSOLD stage when Control Panel is offline must NOT show LIVE
      assert.equal(
        deriveTournamentPhase({
          currentPlayer: samplePlayers[0],
          playerStatus: 'sold',
          liveBid: 25000,
          liveTeam: 'Royal Challengers',
          liveTeamData: { _id: 't1', teamName: 'Royal Challengers', shortName: 'RCB' },
          biddingActive: false,
          isOperatorOnline: false,
          hasLiveActivityInSession: false,
          screenView: 'live',
          summary: { soldPlayers: 2, unsoldPlayers: 1, readyForAuction: 0 },
          players: samplePlayers.slice(0, 3)
        }),
        'completed'
      );
      assert.equal(
        deriveTournamentPhase({
          currentPlayer: samplePlayers[0],
          playerStatus: 'sold',
          liveBid: 25000,
          liveTeam: 'Royal Challengers',
          liveTeamData: { _id: 't1', teamName: 'Royal Challengers', shortName: 'RCB' },
          biddingActive: false,
          isOperatorOnline: false,
          hasLiveActivityInSession: false,
          screenView: 'live',
          summary: { soldPlayers: 2, unsoldPlayers: 1, readyForAuction: 1 },
          players: samplePlayers
        }),
        'paused'
      );
      assert.equal(
        deriveTournamentPhase({
          currentPlayer: samplePlayers[2],
          playerStatus: 'unsold',
          liveBid: 2000,
          biddingActive: false,
          isOperatorOnline: false,
          hasLiveActivityInSession: false,
          screenView: 'live',
          summary: { soldPlayers: 2, unsoldPlayers: 1, readyForAuction: 1 },
          players: samplePlayers
        }),
        'paused'
      );

      // Active live session with SOLD/UNSOLD on stage STILL stays 'live' so spectators see live result strip
      assert.equal(
        deriveTournamentPhase({
          currentPlayer: samplePlayers[0],
          playerStatus: 'sold',
          liveBid: 25000,
          liveTeam: 'Royal Challengers',
          liveTeamData: { _id: 't1', teamName: 'Royal Challengers', shortName: 'RCB' },
          biddingActive: false,
          isOperatorOnline: true,
          hasLiveActivityInSession: false,
          screenView: 'live',
          summary: { soldPlayers: 2, unsoldPlayers: 1, readyForAuction: 0 },
          players: samplePlayers.slice(0, 3)
        }),
        'live'
      );
      assert.equal(
        deriveTournamentPhase({
          currentPlayer: samplePlayers[0],
          playerStatus: 'sold',
          liveBid: 25000,
          liveTeam: 'Royal Challengers',
          biddingActive: false,
          isOperatorOnline: false,
          hasLiveActivityInSession: true,
          screenView: 'live',
          summary: { soldPlayers: 2, unsoldPlayers: 1, readyForAuction: 1 },
          players: samplePlayers
        }),
        'live'
      );

      // Counts & role extraction
      assert.deepEqual(getPlayerStatusCounts(samplePlayers), {
        all: 4,
        upcoming: 1,
        sold: 2,
        unsold: 1
      });
      assert.deepEqual(extractUniqueRoles(samplePlayers), ['All-Rounder', 'Batsman', 'Bowler']);

      // Search & filters
      assert.equal(filterPublicPlayers(samplePlayers, { searchQuery: 'surat' }).length, 1);
      assert.equal(filterPublicPlayers(samplePlayers, { statusFilter: 'sold' }).length, 2);
      assert.equal(filterPublicPlayers(samplePlayers, { statusFilter: 'unsold' }).length, 1);
      assert.equal(filterPublicPlayers(samplePlayers, { roleFilter: 'Bowler', statusFilter: 'upcoming' }).length, 1);

      // Squad sorting puts Icon first, then highest price
      const squad = getTeamSquadPlayers({ _id: 't1', teamName: 'Royal Challengers' }, {}, samplePlayers);
      assert.deepEqual(squad.map((p) => p._id), ['p2', 'p1']);

      // Top bids ranking
      const topBids = getTopBids(samplePlayers, [], 5);
      assert.deepEqual(topBids.map((p) => p._id), ['p2', 'p1']);

      // Newest-first RECENTLY SOLD sorting (soldAt descending, Icon excluded, valid soldAt strictly beats legacy null soldAt)
      const chronologicalList = [
        { _id: 'p_legacy', name: 'Legacy Player', auctionStatus: 'Sold', isIcon: false, soldPrice: 5000, soldAt: null },
        { _id: 'p_early', name: 'Early Sale', auctionStatus: 'Sold', isIcon: false, soldPrice: 6000, soldAt: '2026-11-26T09:00:00.000Z' },
        { _id: 'p_icon', name: 'Icon Star', auctionStatus: 'Icon', isIcon: true, soldPrice: 50000, soldAt: '2026-11-26T12:00:00.000Z' },
        { _id: 'p_unsold', name: 'Unsold Guy', auctionStatus: 'Unsold', isIcon: false, soldPrice: 0, soldAt: '2026-11-26T13:00:00.000Z' },
        { _id: 'p_mid', name: 'Mid Sale', auctionStatus: 'Sold', isIcon: false, soldPrice: 7000, soldAt: '2026-11-26T10:30:00.000Z' },
        { _id: 'p_latest', name: 'Latest Sale', auctionStatus: 'Sold', isIcon: false, soldPrice: 9000, soldAt: '2026-11-26T11:45:00.000Z' },
        { _id: 'p_legacy_2', name: 'Legacy Player 2', auctionStatus: 'Sold', isIcon: false, soldPrice: 5500, soldAt: null }
      ];
      const recentOrdered = getRecentlySoldPlayers(chronologicalList, 5);
      assert.deepEqual(
        recentOrdered.map((p) => p._id),
        ['p_latest', 'p_mid', 'p_early', 'p_legacy_2', 'p_legacy'],
        'Recently sold must rank newest soldAt first, exclude Icon/Unsold, and place valid soldAt ahead of legacy records'
      );

      // Simulate instant updateAudienceScreen SOLD transition in live players list
      const readyPlayer = { _id: 'p_new_live', name: 'Instant Sold', auctionStatus: 'ReadyForAuction', isIcon: false, basePrice: 1000, soldPrice: 0, soldTo: null, soldAt: null };
      const liveUpdatedPlayers = applySoldPlayerUpdate([...chronologicalList, readyPlayer], {
        status: 'sold',
        bidAmount: 15000,
        teamId: 't1',
        teamName: 'Royal Challengers',
        shortName: 'RCB',
        soldAt: '2026-11-26T14:00:00.000Z',
        player: readyPlayer
      });
      const updatedRecent = getRecentlySoldPlayers(liveUpdatedPlayers, 4);
      assert.equal(updatedRecent[0]._id, 'p_new_live', 'Newly sold player must immediately take position #1');
      assert.equal(updatedRecent[0].soldPrice, 15000);
      assert.equal(updatedRecent[1]._id, 'p_latest');

      // Unified RECENTLY BID ordering (Sold + Unsold newest-first, Icon & ReadyForAuction excluded)
      const mixedPool = [
        { _id: 'b_legacy_sold', name: 'Legacy Sold', auctionStatus: 'Sold', isIcon: false, soldPrice: 4000, soldAt: null, unsoldAt: null },
        { _id: 'b_sold_1', name: 'Sold Earlier', auctionStatus: 'Sold', isIcon: false, soldPrice: 8000, soldAt: '2026-11-26T09:00:00.000Z', unsoldAt: null },
        { _id: 'b_unsold_1', name: 'Unsold Middle', auctionStatus: 'Unsold', isIcon: false, soldPrice: 0, soldAt: null, unsoldAt: '2026-11-26T10:15:00.000Z' },
        { _id: 'b_icon', name: 'Icon Captain', auctionStatus: 'Icon', isIcon: true, soldPrice: 60000, soldAt: '2026-11-26T15:00:00.000Z', unsoldAt: null },
        { _id: 'b_sold_2', name: 'Sold Later', auctionStatus: 'Sold', isIcon: false, soldPrice: 12000, soldAt: '2026-11-26T11:30:00.000Z', unsoldAt: null },
        { _id: 'b_unsold_latest', name: 'Unsold Latest', auctionStatus: 'Unsold', isIcon: false, soldPrice: 0, soldAt: null, unsoldAt: '2026-11-26T12:45:00.000Z' },
        { _id: 'b_ready', name: 'Upcoming Guy', auctionStatus: 'ReadyForAuction', isIcon: false, soldPrice: 0, soldAt: null, unsoldAt: null }
      ];
      assert.deepEqual(
        getRecentlyBidPlayers(mixedPool, 5).map((p) => p._id),
        ['b_unsold_latest', 'b_sold_2', 'b_unsold_1', 'b_sold_1', 'b_legacy_sold'],
        'getRecentlyBidPlayers must merge Sold and Unsold strictly newest-first'
      );

      // Instant UNSOLD socket transition bumps newly unsold player to #1 of RECENTLY BID
      const readyNext = { _id: 'b_next_unsold', name: 'Instant Unsold', auctionStatus: 'ReadyForAuction', isIcon: false, basePrice: 2000, soldPrice: 0, soldTo: null, soldAt: null, unsoldAt: null };
      const afterUnsoldLive = applyUnsoldPlayerUpdate([...mixedPool, readyNext], {
        status: 'unsold',
        bidAmount: 2000,
        unsoldAt: '2026-11-26T14:10:00.000Z',
        player: readyNext
      });
      const latestBids = getRecentlyBidPlayers(afterUnsoldLive, 4);
      assert.equal(latestBids[0]._id, 'b_next_unsold');
      assert.equal(latestBids[0].auctionStatus, 'Unsold');
      assert.equal(latestBids[1]._id, 'b_unsold_latest');
    });
  });

  describe('2. Strict Privacy, Read-Only & Common BID Compliance Across Mobile Public Hub', () => {
    test('2A. Mobile hub components block private fields, mutations, and render approved fields + player.age safely', () => {
      const publicHubFiles = [
        'pages/PublicMobileHub.jsx',
        'components/public-hub/PublicBrandSplash.jsx',
        'components/public-hub/PublicMobileHeader.jsx',
        'components/public-hub/MobileOverviewTab.jsx',
        'components/public-hub/MobileLiveTab.jsx',
        'components/public-hub/MobileTeamsTab.jsx',
        'components/public-hub/MobilePlayersTab.jsx',
        'components/public-hub/MobileStatsTab.jsx',
        'components/public-hub/publicHubUtils.js'
      ];

      const forbiddenIdentifiers = [
        'fatherName',
        'customData',
        'remoteAccessEnabled',
        'remoteUsername',
        'remotePasswordHash',
        'upiQrUrl',
        'upiId',
        'paymentMessage',
        'ownerName',
        'isRegistrationOpen',
        'autoIncrementSlabs',
        '/api/auction/bid',
        '/api/auction/common-bid',
        '/api/players/sell',
        '/api/players/unsold',
        '/api/tournament/public-live-status',
        'Waiting for Opening Bid'
      ];

      for (const relPath of publicHubFiles) {
        const content = readFrontendFile(relPath);
        for (const forbidden of forbiddenIdentifiers) {
          assert.equal(
            content.includes(forbidden),
            false,
            `${relPath} must never contain private/mutation identifier "${forbidden}"`
          );
        }
      }

      const headerSrc = readFrontendFile('components/public-hub/PublicMobileHeader.jsx');
      const overviewTabSrc = readFrontendFile('components/public-hub/MobileOverviewTab.jsx');
      const liveTabSrc = readFrontendFile('components/public-hub/MobileLiveTab.jsx');
      const teamsTabSrc = readFrontendFile('components/public-hub/MobileTeamsTab.jsx');
      const playersTabSrc = readFrontendFile('components/public-hub/MobilePlayersTab.jsx');
      const mobileHubSrc = readFrontendFile('pages/PublicMobileHub.jsx');
      const splashSrc = readFrontendFile('components/public-hub/PublicBrandSplash.jsx');
      const appSrc = readFrontendFile('App.jsx');

      // Supports allowed player.age display cleanly
      assert.match(liveTabSrc, /currentPlayer\.age/);
      assert.match(teamsTabSrc, /player\.age/);
      assert.match(playersTabSrc, /player\.age/);

      // Preserves Common BID isAwaitingTeam clearing & calm non-live standby cards
      assert.match(liveTabSrc, /!isAwaitingTeam/);
      assert.match(liveTabSrc, /Auction Not Live Yet/);
      assert.match(liveTabSrc, /Auction Currently Paused/);
      assert.match(overviewTabSrc, /Tournament Overview/);
      assert.match(overviewTabSrc, /getRecentlyBidPlayers/);
      assert.match(liveTabSrc, /getRecentlyBidPlayers/);
      assert.match(overviewTabSrc, /Recently Bid/);
      assert.match(liveTabSrc, /Recently Bid/);
      assert.equal(overviewTabSrc.includes('Recently Sold'), false);
      assert.equal(liveTabSrc.includes('Recently Sold'), false);
      assert.match(readFrontendFile('hooks/usePublicAuctionStream.js'), /applySoldPlayerUpdate/);
      assert.match(readFrontendFile('hooks/usePublicAuctionStream.js'), /applyUnsoldPlayerUpdate/);
      assert.match(
        readFrontendFile('hooks/usePublicAuctionStream.js'),
        /socket\.on\('disconnect'[\s\S]*prev === 'blocked' \? 'blocked' : 'reconnecting'/
      );
      assert.match(overviewTabSrc, /tournament\?\.name/);
      assert.match(overviewTabSrc, /tournament\?\.venue/);
      assert.match(overviewTabSrc, /View Poster/);

      // CLM Brand Splash, Header Bar & Footer links open Landing Page in a new tab safely
      assert.match(splashSrc, /\/branding\/clm-app-icon-180\.png/);
      assert.match(splashSrc, /CricLeagueManager/);
      assert.match(headerSrc, /href="\/"/);
      assert.match(headerSrc, /target="_blank"/);
      assert.match(headerSrc, /rel="noopener noreferrer"/);
      assert.match(headerSrc, /Host Auction/);
      assert.match(mobileHubSrc, /<PublicBrandSplash/);
      assert.match(mobileHubSrc, /Powered by/);
      assert.match(mobileHubSrc, /href="\/"/);
      assert.match(mobileHubSrc, /target="_blank"/);
      assert.match(mobileHubSrc, /rel="noopener noreferrer"/);

      // 5 tabs & Smart Overview-First / Auto-Switch-to-Live UX
      assert.match(mobileHubSrc, /id:\s*'overview'/);
      assert.match(mobileHubSrc, /id:\s*'live'/);
      assert.match(mobileHubSrc, /id:\s*'teams'/);
      assert.match(mobileHubSrc, /id:\s*'players'/);
      assert.match(mobileHubSrc, /id:\s*'stats'/);
      assert.match(mobileHubSrc, /phase === 'live' \? 'live' : 'overview'/);
      assert.match(mobileHubSrc, /Auction is LIVE/);

      // Uses shared hook without duplicate direct axios/fetch logic or /auth redirect
      assert.match(mobileHubSrc, /usePublicAuctionStream/);
      assert.equal(mobileHubSrc.includes('/auth'), false);
      assert.match(appSrc, /<Route path="\/tournament\/:tournamentId" element=\{<PublicMobileHub \/>\} \/>/);
    });
  });

  describe('3. Dashboard 2-Option Modal & Un-gated Plan Access', () => {
    test('3A. LiveScreenShareModal and Dashboard wire both public links, WhatsApp share, public toggle, and allow all plans', () => {
      const modalSrc = readFrontendFile('components/dashboard/LiveScreenShareModal.jsx');
      const dashboardSrc = readFrontendFile('pages/Dashboard.jsx');

      // Modal offers both separate routes cleanly
      assert.match(modalSrc, /Live Screen for Projector/);
      assert.match(modalSrc, /`\$\{origin\}\/live\/\$\{tournament\._id\}`/);
      assert.match(modalSrc, /Live Screen for Mobile Phone/);
      assert.match(modalSrc, /`\$\{origin\}\/tournament\/\$\{tournament\._id\}`/);
      assert.match(modalSrc, /api\.whatsapp\.com\/send\?text=/);
      assert.match(modalSrc, /\/api\/tournament\/public-live-status/);
      assert.match(modalSrc, /method:\s*'patch'/);

      // Dashboard opens modal from both Hero card (all viewports) and HamburgerMenu without canLiveScreen gating
      assert.match(dashboardSrc, /<LiveScreenShareModal/);
      assert.match(dashboardSrc, /case 'view-auction':\s*setShowLiveScreenModal\(true\)/);
      assert.equal(
        dashboardSrc.includes('activePolicy.canLiveScreen'),
        false,
        'Dashboard must NOT gate Live Screen behind activePolicy.canLiveScreen'
      );
      assert.equal(
        /hidden sm:flex[^\n]*Audience TV Display|hidden sm:flex[^\n]*Live Screen/.test(dashboardSrc),
        false,
        'Dashboard Live Screen button must remain visible on mobile screens too'
      );
    });
  });
});
