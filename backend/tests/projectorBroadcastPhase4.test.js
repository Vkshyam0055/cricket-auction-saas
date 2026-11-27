const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const frontendSrc = path.resolve(__dirname, '../../Frontend/src');
const readFrontendFile = (relPath) => fs.readFileSync(path.join(frontendSrc, relPath), 'utf8');

describe('Projector Broadcast Upgrade — Phase 4: Broadcast Verdict Overlay & Phase 3C Polishes', () => {
  test('1. SoldUnsoldOverlay adapts to night/day/projector themes, shows player identity, uses TeamCrestBadge & CurrencyValue, and removes stale round copy & neon glow', () => {
    const overlaySrc = readFrontendFile('components/live-screen/SoldUnsoldOverlay.jsx');

    assert.match(overlaySrc, /displayMode = 'night'/);
    assert.match(overlaySrc, /getDisplayTheme\(displayMode\)/);
    assert.match(overlaySrc, /getPlayerDisplayMeta\(player\)/);
    assert.match(overlaySrc, /<TeamCrestBadge/);
    assert.match(overlaySrc, /<CurrencyValue/);
    assert.match(overlaySrc, /animate-stamp-sold/);
    assert.match(overlaySrc, /animate-stamp-unsold/);
    assert.match(overlaySrc, /Official Auction Result/);
    assert.match(overlaySrc, /No Winning Bid • Returned to Pool/);
    assert.match(overlaySrc, /pb-14/);

    for (const forbiddenCopy of ['Round 1 Concluded', 'Eligible for Round-2 Pool', 'via.placeholder.com']) {
      assert.equal(overlaySrc.includes(forbiddenCopy), false, `SoldUnsoldOverlay must not contain "${forbiddenCopy}"`);
    }

    for (const forbiddenStyle of [
      'shadow-[0_0_',
      'drop-shadow-[',
      'purple-',
      'indigo-',
      'violet-',
      'blue-',
      'slate-',
      'bg-black/'
    ]) {
      assert.equal(overlaySrc.includes(forbiddenStyle), false, `SoldUnsoldOverlay must not contain "${forbiddenStyle}"`);
    }

    for (const forbiddenField of ['mobile', 'fatherName', 'customData', 'ownerName', 'setDisplayMode', '/dashboard', '/auth']) {
      assert.equal(overlaySrc.includes(forbiddenField), false, `SoldUnsoldOverlay must not expose "${forbiddenField}"`);
    }
  });

  test('2. SoldUnsoldOverlay strictly suppresses winning price, team name, shortName, and logo on UNSOLD', () => {
    const overlaySrc = readFrontendFile('components/live-screen/SoldUnsoldOverlay.jsx');

    assert.match(overlaySrc, /const winningName = isSold\s*\?/);
    assert.match(overlaySrc, /const winningShortName = isSold\s*\?/);
    assert.match(overlaySrc, /const winningLogo = isSold\s*\?/);

    const isSoldStart = overlaySrc.indexOf('{isSold ? (');
    const unsoldSplit = overlaySrc.indexOf('animate-stamp-unsold', isSoldStart);
    assert.ok(isSoldStart > 0 && unsoldSplit > isSoldStart, 'Expected clean isSold / UNSOLD JSX branch split');
    const unsoldJsx = overlaySrc.slice(unsoldSplit);

    for (const leakedToken of [
      'winningName',
      'winningShortName',
      'winningLogo',
      'liveBid',
      'TeamCrestBadge',
      'CurrencyValue',
      'Acquired By',
      'Final Hammer Price'
    ]) {
      assert.equal(unsoldJsx.includes(leakedToken), false, `UNSOLD JSX branch must not reference "${leakedToken}"`);
    }
  });

  test('3. Frontend/src/index.css keeps .animate-stamp-sold and .animate-stamp-unsold without blur or comical tilt', () => {
    const cssSrc = readFrontendFile('index.css');

    assert.match(cssSrc, /\.animate-stamp-sold/);
    assert.match(cssSrc, /\.animate-stamp-unsold/);
    assert.match(cssSrc, /@keyframes stampSlam/);
    assert.match(cssSrc, /@keyframes unsoldStampSlam/);
    assert.equal(cssSrc.includes('blur('), false, 'index.css must not use blurry slam filters');
    assert.equal(cssSrc.includes('rotate('), false, 'index.css must not use tilted slam rotations');
  });

  test('4. PublicProjectorScreen wires displayMode, player, and gated activeBidderTeam to SoldUnsoldOverlay', () => {
    const projectorSrc = readFrontendFile('pages/PublicProjectorScreen.jsx');

    assert.match(projectorSrc, /<SoldUnsoldOverlay/);
    assert.match(projectorSrc, /displayMode=\{displayMode\}/);
    assert.match(projectorSrc, /player=\{currentPlayer\}/);
    assert.match(projectorSrc, /playerStatus=\{stageState\.suppressResultOverlay \? 'bidding' : playerStatus\}/);
    assert.match(projectorSrc, /liveTeam=\{stageState\.shouldShowLeadingTeam \? liveTeam : ''\}/);
    assert.match(projectorSrc, /activeBidderTeam=\{stageState\.shouldShowLeadingTeam \? activeBidderTeam : null\}/);
  });

  test('5. Phase 3C Polishes: BottomTeamsPurseStrip avoids last-page stretching & Spotlight uses crest seal fallback', () => {
    const primitivesSrc = readFrontendFile('components/live-screen/BroadcastPrimitives.jsx');
    const spotlightSrc = readFrontendFile('components/live-screen/layouts/SpotlightStageLayout.jsx');

    const stripBlock = primitivesSrc.slice(
      primitivesSrc.indexOf('export function BottomTeamsPurseStrip'),
      primitivesSrc.indexOf('const STATUS_ICON_MAP')
    );
    assert.match(stripBlock, /const slotCount = needsCycle\s*\?\s*MAX_SINGLE_ROW_TEAMS\s*:\s*Math\.max\(1, visibleTeams\.length\)/);
    assert.match(stripBlock, /gridTemplateColumns:\s*`repeat\(\$\{slotCount\}, minmax\(0, 1fr\)\)`/);
    assert.equal(stripBlock.includes('auto-cols-fr'), false, 'BottomTeamsPurseStrip must not stretch sparse last pages');

    assert.match(primitivesSrc, /fallbackMode === 'crest'/);
    assert.match(primitivesSrc, /border border-dashed/);
    assert.match(spotlightSrc, /fallbackMode="crest"/);
  });
});
