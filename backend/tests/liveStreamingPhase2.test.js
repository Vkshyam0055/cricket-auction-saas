const { test, describe, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

require('./testMongoGuard');

const frontendSrc = path.resolve(__dirname, '../../Frontend/src');
const readFrontendFile = (relPath) => fs.readFileSync(path.join(frontendSrc, relPath), 'utf8');

const loadPlanHelperModule = () => {
  const src = readFrontendFile('utils/planHelper.js')
    .replace(/import\s+\{\s*apiRequest\s*\}\s+from\s+['"]\.\/apiClient['"];?/, 'const apiRequest = async () => ({ data: [] });')
    .replace(/export\s+const\s+/g, 'const ');
  const factory = new Function(
    `${src}\nreturn { DEFAULT_PLAN_POLICIES, normalizePlanName, getCachedPlans, fetchAndCachePlans, getEffectivePlanPolicy };`
  );
  return factory();
};

describe('Phase 2: Super Admin Toggle, Plan Helper, Share Modal & Live Streaming Studio UI Contracts', () => {
  let originalLocalStorage;

  const createMemoryStorage = () => {
    const store = new Map();
    return {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      clear: () => store.clear()
    };
  };

  beforeEach(() => {
    originalLocalStorage = global.localStorage;
    global.localStorage = createMemoryStorage();
  });

  afterEach(() => {
    global.localStorage = originalLocalStorage;
  });

  test('1. planHelper defaults canLiveStreaming to true across plans, respects false in cache, and allows SuperAdmin', () => {
    const {
      DEFAULT_PLAN_POLICIES,
      getEffectivePlanPolicy
    } = loadPlanHelperModule();

    assert.equal(DEFAULT_PLAN_POLICIES.Free.canLiveStreaming, true);
    assert.equal(DEFAULT_PLAN_POLICIES.Basic.canLiveStreaming, true);
    assert.equal(DEFAULT_PLAN_POLICIES.Pro.canLiveStreaming, true);

    assert.equal(getEffectivePlanPolicy('Free', 'Organizer').canLiveStreaming, true);
    assert.equal(getEffectivePlanPolicy('Basic', 'Organizer').canLiveStreaming, true);
    assert.equal(getEffectivePlanPolicy('Pro', 'Organizer').canLiveStreaming, true);

    // Cached plan disabling canLiveStreaming blocks Organizer on Free plan
    global.localStorage.setItem(
      'cricauction_plans_cache',
      JSON.stringify([
        { name: 'Free', teamLimit: 3, playerLimit: 50, canLiveStreaming: false },
        { name: 'Basic', teamLimit: 8, playerLimit: 150, canLiveStreaming: true },
        { name: 'Pro', teamLimit: -1, playerLimit: -1, canLiveStreaming: true }
      ])
    );

    assert.equal(getEffectivePlanPolicy('Free', 'Organizer').canLiveStreaming, false);
    assert.equal(getEffectivePlanPolicy('Basic', 'Organizer').canLiveStreaming, true);
    assert.equal(getEffectivePlanPolicy('Free', 'SuperAdmin').canLiveStreaming, true);

    // Legacy cached plan missing canLiveStreaming defaults safely to true
    global.localStorage.setItem(
      'cricauction_plans_cache',
      JSON.stringify([{ name: 'Free', teamLimit: 3, playerLimit: 50 }])
    );
    assert.equal(getEffectivePlanPolicy('Free', 'Organizer').canLiveStreaming, true);
  });

  test('2. SuperAdmin.jsx exposes canLiveStreaming badge and modal toggle', () => {
    const superAdminSrc = readFrontendFile('pages/SuperAdmin.jsx');
    assert.match(superAdminSrc, /canLiveStreaming:\s*typeof plan\.canLiveStreaming === 'boolean' \? plan\.canLiveStreaming : true/);
    assert.match(superAdminSrc, /canLiveStreaming:\s*Boolean\(planForm\.canLiveStreaming\)/);
    assert.match(superAdminSrc, /Live Streaming Studio \(OBS \/ vMix \/ Prism\)/);
  });

  test('3. Dashboard, HamburgerMenu, LiveScreenShareModal & App wire /live-studio without gating canLiveScreen', () => {
    const dashboardSrc = readFrontendFile('pages/Dashboard.jsx');
    const modalSrc = readFrontendFile('components/dashboard/LiveScreenShareModal.jsx');
    const menuSrc = readFrontendFile('components/HamburgerMenu.jsx');
    const appSrc = readFrontendFile('App.jsx');

    // Critical Phase D regression rule: Dashboard MUST NEVER touch activePolicy.canLiveScreen
    assert.equal(dashboardSrc.includes('activePolicy.canLiveScreen'), false);
    assert.match(dashboardSrc, /case 'live-studio':\s*navigate\('\/live-studio'\)/);
    assert.match(dashboardSrc, /canLiveStreaming=\{activePolicy\.canLiveStreaming\}/);

    assert.match(menuSrc, /key:\s*'live-studio'/);

    // Modal preserves Projector + Mobile Hub and adds 3rd Live Streaming Studio option
    assert.match(modalSrc, /Live Screen for Projector/);
    assert.match(modalSrc, /Live Screen for Mobile Phone/);
    assert.match(modalSrc, /Live Streaming Studio/);
    assert.match(modalSrc, /navigate\('\/live-studio'\)/);

    // Protected /live-studio route + public /broadcast/:tournamentId route
    assert.match(appSrc, /<Route path="\/live-studio" element=\{<ProtectedRoute><LiveStreamingStudio \/><\/ProtectedRoute>\} \/>/);
    assert.match(appSrc, /<Route path="\/broadcast\/:tournamentId" element=\{<BroadcastOverlayScreen \/>\} \/>/);
  });

  test('4. LiveStreamingStudio & StudioLivePreview keep global document/body opaque, avoid fake camera controls, and preserve sponsor PNG transparency', () => {
    const studioPageSrc = readFrontendFile('pages/LiveStreamingStudio.jsx');
    const previewSrc = readFrontendFile('components/broadcast-studio/StudioLivePreview.jsx');
    const urlCardSrc = readFrontendFile('components/broadcast-studio/StudioUrlCard.jsx');
    const sceneControlsSrc = readFrontendFile('components/broadcast-studio/StudioSceneControls.jsx');
    const sponsorMgrSrc = readFrontendFile('components/broadcast-studio/StudioSponsorManager.jsx');
    const setupGuidesSrc = readFrontendFile('components/broadcast-studio/StudioSetupGuides.jsx');
    const studioHookSrc = readFrontendFile('hooks/useBroadcastStudio.js');

    // Never touch document.body / html background transparency inside Studio
    for (const src of [studioPageSrc, previewSrc]) {
      assert.equal(src.includes('BroadcastViewportShell'), false);
      assert.equal(src.includes('document.body.style'), false);
      assert.equal(src.includes('document.documentElement.style'), false);
    }

    // Master URL card covers masking, enable toggle, WhatsApp/phone share, and token regeneration
    assert.match(urlCardSrc, /onToggleBroadcast/);
    assert.match(urlCardSrc, /onRegenerateToken/);
    assert.match(urlCardSrc, /Send to Phone/);

    // Scene controls expose all 5 scenes + theme registry without fake camera mix buttons
    for (const sceneId of ['live', 'team-budget', 'summary', 'break', 'clean-camera']) {
      assert.equal(sceneControlsSrc.includes(`'${sceneId}'`), true, `Missing scene: ${sceneId}`);
    }
    assert.equal(sceneControlsSrc.includes('PiP'), false);

    // Sponsor upload preserves raw PNG/WebP transparency without JPEG re-encoding
    assert.match(sponsorMgrSrc, /image\/png/);
    assert.match(sponsorMgrSrc, /image\/webp/);
    assert.match(sponsorMgrSrc, /uploadImageToCloudinary\(file,\s*file\.name\)/);
    assert.equal(sponsorMgrSrc.includes('toDataURL('), false);

    // Setup guides include Prism Mobile & OBS/vMix Desktop specs
    assert.match(setupGuidesSrc, /Prism Live Studio/);
    assert.match(setupGuidesSrc, /OBS/);
    assert.match(setupGuidesSrc, /1920/);
    assert.match(setupGuidesSrc, /1080/);
    assert.match(setupGuidesSrc, /60/);

    // Hook exercises all Phase 1 broadcast endpoints
    assert.match(studioHookSrc, /\/api\/broadcast\/config/);
    assert.match(studioHookSrc, /\/api\/broadcast\/toggle/);
    assert.match(studioHookSrc, /\/api\/broadcast\/token\/regenerate/);
    assert.match(studioHookSrc, /\/api\/broadcast\/sponsors/);
  });

  test('5. Phase 2B auto-orientation (16:9 & 9:16), solid opaque panels, Studio preview toggle & TeamBudget pagination', () => {
    const shellSrc = readFrontendFile('components/broadcast/BroadcastViewportShell.jsx');
    const rendererSrc = readFrontendFile('components/broadcast/BroadcastSceneRenderer.jsx');
    const themeSrc = readFrontendFile('components/broadcast/broadcastThemeRegistry.js');
    const lowerThirdSrc = readFrontendFile('components/broadcast/BroadcastLowerThird.jsx');
    const tickerSrc = readFrontendFile('components/broadcast/BroadcastPurseTicker.jsx');
    const teamBudgetSrc = readFrontendFile('components/broadcast/scenes/TeamBudgetOverlay.jsx');
    const previewSrc = readFrontendFile('components/broadcast-studio/StudioLivePreview.jsx');

    // Auto-orientation 16:9 (1920x1080) & 9:16 (1080x1920)
    assert.match(shellSrc, /1920/);
    assert.match(shellSrc, /1080/);
    assert.match(shellSrc, /'portrait'/);
    assert.match(shellSrc, /'landscape'/);
    assert.match(shellSrc, /orientationchange/);

    // Scene renderer forwards orientation to all scenes & bars
    assert.match(rendererSrc, /orientation\s*=\s*'landscape'/);
    assert.match(rendererSrc, /<TeamBudgetOverlay[\s\S]*orientation=\{orientation\}/);
    assert.match(rendererSrc, /<BroadcastLowerThird[\s\S]*orientation=\{orientation\}/);

    // Solid Tailwind v3 bracketed opacity surfaces (zero uncompiled /92 or /94 classes)
    assert.equal(themeSrc.includes('[0.96]'), true);
    assert.equal(themeSrc.includes('/92'), false);
    assert.equal(themeSrc.includes('/94'), false);

    // Lower third & Purse ticker support both orientations + Common BID suppression
    assert.match(lowerThirdSrc, /isPortrait/);
    assert.match(lowerThirdSrc, /!isAwaitingTeam/);
    assert.match(tickerSrc, /orientation === 'portrait' \? 2 : 4/);

    // TeamBudgetOverlay preserves ICON / RETAINED and auto-pagination
    assert.equal(teamBudgetSrc.includes('ICON / RETAINED'), true);
    assert.match(teamBudgetSrc, /PAGE \{safePage \+ 1\} \/ \{totalPages\}/);
    assert.match(teamBudgetSrc, /isPortrait \? 6 : 7/);

    // StudioLivePreview includes 16:9 / 9:16 toggle + z-0/z-10 layering without touching global body
    assert.match(previewSrc, /16:9/);
    assert.match(previewSrc, /9:16/);
    assert.match(previewSrc, /z-0/);
    assert.match(previewSrc, /z-10/);
    assert.equal(previewSrc.includes('document.body.style'), false);
  });
});
