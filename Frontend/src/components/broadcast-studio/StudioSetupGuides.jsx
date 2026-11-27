import { useState } from 'react';
import { BookOpen, Check, Copy, Laptop, MessageCircle, Smartphone } from 'lucide-react';

const OBS_SPECS = [
  { label: 'Width', value: '1920' },
  { label: 'Height', value: '1080' },
  { label: 'FPS', value: '60' }
];

export default function StudioSetupGuides({ masterBroadcastUrl, tournamentName }) {
  const [activeTab, setActiveTab] = useState('prism');
  const [copiedSpec, setCopiedSpec] = useState('');

  const handleCopySpec = async (key, value) => {
    try {
      await navigator.clipboard?.writeText(String(value));
      setCopiedSpec(key);
      setTimeout(() => setCopiedSpec(''), 1500);
    } catch {
      // ignore
    }
  };

  const handleSendToPhone = () => {
    if (!masterBroadcastUrl) return;
    const msg = `${tournamentName || 'Cricket Auction'} — Open in Prism Live Studio (Web Widget Overlay):\n${masterBroadcastUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5 space-y-4 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <BookOpen className="w-4 h-4 text-amber-400" />
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider text-white">
              Go Live on YouTube, Facebook &amp; Multistream
            </h2>
            <p className="text-xs text-slate-400">
              Choose Mobile (Zero Laptop) or Desktop Pro setup
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('prism')}
            className={`px-3 py-1.5 rounded-lg text-xs font-black inline-flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === 'prism'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Mobile Live (Prism Live Studio)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('obs')}
            className={`px-3 py-1.5 rounded-lg text-xs font-black inline-flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === 'obs'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Laptop className="w-3.5 h-3.5" />
            <span>Desktop Pro (OBS / vMix / Wirecast)</span>
          </button>
        </div>
      </div>

      {activeTab === 'prism' ? (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-black uppercase tracking-wider text-emerald-300">
              Free • Android &amp; iPhone • Zero Laptop Needed
            </span>
            <button
              type="button"
              onClick={handleSendToPhone}
              disabled={!masterBroadcastUrl}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Send Link to Phone</span>
            </button>
          </div>

          <ol className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-200">
            <li className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 space-y-1">
              <div className="font-black text-emerald-300">1. Install &amp; Connect Channel</div>
              <p className="text-slate-400">
                Install the free <strong>Prism Live Studio</strong> app on Android or iPhone and connect your YouTube or Facebook Live account.
              </p>
            </li>
            <li className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 space-y-1">
              <div className="font-black text-emerald-300">2. Add Web / Overlay Widget</div>
              <p className="text-slate-400">
                Tap <strong>Send Link to Phone</strong> (or copy the Master URL), open Prism&apos;s overlay menu, add a <strong>Web / URL Widget</strong>, and paste the link.
              </p>
            </li>
            <li className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 space-y-1">
              <div className="font-black text-emerald-300">3. Stretch Fullscreen &amp; Go Live</div>
              <p className="text-slate-400">
                Stretch the transparent overlay edge-to-edge over your phone camera and tap <strong>Go Live</strong>. Scene switches happen here in real time!
              </p>
            </li>
          </ol>
        </div>
      ) : (
        <div className="rounded-xl border border-amber-500/30 bg-amber-950/15 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-black uppercase tracking-wider text-amber-300">
              OBS Studio / vMix / Wirecast Browser Source Specs
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {OBS_SPECS.map((spec) => (
                <button
                  key={spec.label}
                  type="button"
                  onClick={() => handleCopySpec(spec.label, spec.value)}
                  className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 hover:border-amber-400/60 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="text-slate-400">{spec.label}:</span>
                  <span className="font-mono text-amber-300">{spec.value}</span>
                  {copiedSpec === spec.label ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3 text-slate-500" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <ol className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-200">
            <li className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 space-y-1">
              <div className="font-black text-amber-300">1. Add Browser Source Above Camera</div>
              <p className="text-slate-400">
                In OBS / vMix, add a <strong>Browser Source</strong> above your camera/capture layer, paste the Master URL, and set <strong>1920 x 1080</strong> at <strong>60 FPS</strong>.
              </p>
            </li>
            <li className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 space-y-1">
              <div className="font-black text-amber-300">2. Zero Chroma Key Required</div>
              <p className="text-slate-400">
                Background is natively 100% alpha-transparent. No green-screen filter needed—your stage camera stays crystal clear underneath.
              </p>
            </li>
            <li className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 space-y-1">
              <div className="font-black text-amber-300">3. Stream &amp; Record Locally for Free</div>
              <p className="text-slate-400">
                Connect your YouTube / Facebook stream key in OBS, and optionally click <strong>Start Recording</strong> to save Full HD video with graphics locally for free.
              </p>
            </li>
          </ol>
        </div>
      )}
    </section>
  );
}
