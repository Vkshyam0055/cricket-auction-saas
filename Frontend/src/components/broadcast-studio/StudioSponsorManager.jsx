import { useState } from 'react';
import { ArrowDown, ArrowUp, Award, Plus, Trash2, UploadCloud } from 'lucide-react';
import { uploadImageToCloudinary } from '../../utils/cloudinaryUpload';

const ALLOWED_TYPES = new Set(['image/png', 'image/webp', 'image/svg+xml', 'image/jpeg']);

const THUMB_CHECKER_STYLE = {
  backgroundColor: '#0f172a',
  backgroundImage:
    'linear-gradient(45deg, #334155 25%, transparent 25%), linear-gradient(-45deg, #334155 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #334155 75%), linear-gradient(-45deg, transparent 75%, #334155 75%)',
  backgroundSize: '12px 12px',
  backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0px'
};

export default function StudioSponsorManager({
  sponsors = [],
  saving = false,
  onAddSponsor,
  onUpdateSponsor,
  onDeleteSponsor,
  onReorderSponsor
}) {
  const [name, setName] = useState('');
  const [label, setLabel] = useState('PRESENTED BY');
  const [logoUrl, setLogoUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState('');

  const sortedSponsors = [...sponsors].sort((a, b) => Number(a.order || 0) - Number(b.order || 0));

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setFormError('');

    if (!ALLOWED_TYPES.has(file.type)) {
      setFormError('Please select a PNG, WebP, SVG, or JPEG logo file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Sponsor logo must be smaller than 5MB.');
      return;
    }

    setUploading(true);
    try {
      // Upload raw File directly so PNG/WebP transparency is preserved
      const secureUrl = await uploadImageToCloudinary(file, file.name);
      setLogoUrl(secureUrl);
    } catch {
      setFormError('Logo upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleAdd = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!name.trim()) {
      setFormError('Sponsor name is required.');
      return;
    }
    if (!logoUrl.trim()) {
      setFormError('Please upload a sponsor logo first.');
      return;
    }

    const result = await onAddSponsor({
      name: name.trim(),
      logoUrl: logoUrl.trim(),
      label: label.trim()
    });
    if (result) {
      setName('');
      setLogoUrl('');
    }
  };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5 space-y-4 shadow-xl">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-amber-400" />
          <h2 className="text-sm font-black uppercase tracking-wider text-white">
            Sponsor Logo Manager
          </h2>
        </div>
        <span className="text-[11px] font-bold text-slate-400 tabular-nums">
          {sortedSponsors.length}/20
        </span>
      </div>

      <form onSubmit={handleAdd} className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            placeholder="Sponsor Name (e.g. Apex Sports)"
            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-white placeholder-slate-500 outline-none focus:border-amber-400"
          />
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            maxLength={60}
            placeholder="Label (e.g. PRESENTED BY)"
            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-white placeholder-slate-500 outline-none focus:border-amber-400"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <label className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 inline-flex items-center gap-2 cursor-pointer transition">
              <UploadCloud className="w-4 h-4 text-amber-400" />
              <span>{uploading ? 'Uploading...' : 'Upload Transparent PNG / WebP'}</span>
              <input
                type="file"
                accept="image/png,image/webp,image/svg+xml,image/jpeg"
                onChange={handleFileChange}
                disabled={uploading}
                className="hidden"
              />
            </label>

            {logoUrl ? (
              <div
                className="w-16 h-10 rounded-lg border border-slate-700 p-1 flex items-center justify-center overflow-hidden"
                style={THUMB_CHECKER_STYLE}
              >
                <img src={logoUrl} alt="Sponsor preview" className="max-w-full max-h-full object-contain" />
              </div>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={uploading || saving}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Sponsor</span>
          </button>
        </div>

        {formError ? (
          <p className="text-xs font-semibold text-rose-400">{formError}</p>
        ) : null}
      </form>

      {/* Sponsor List */}
      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
        {sortedSponsors.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-3">
            No sponsors added yet. Upload a transparent PNG logo to display in the broadcast header &amp; break screens.
          </p>
        ) : (
          sortedSponsors.map((sponsor, idx) => (
            <div
              key={sponsor._id}
              className="rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-14 h-9 rounded-lg border border-slate-700 p-1 flex items-center justify-center shrink-0 overflow-hidden"
                  style={THUMB_CHECKER_STYLE}
                >
                  <img src={sponsor.logoUrl} alt={sponsor.name} className="max-w-full max-h-full object-contain" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-white truncate">{sponsor.name}</div>
                  {sponsor.label ? (
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300 truncate">
                      {sponsor.label}
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => onUpdateSponsor(sponsor._id, { isActive: sponsor.isActive === false })}
                  className={`px-2 py-1 rounded-lg border text-[10px] font-black uppercase cursor-pointer ${
                    sponsor.isActive !== false
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                >
                  {sponsor.isActive !== false ? 'Active' : 'Hidden'}
                </button>

                <button
                  type="button"
                  disabled={saving || idx === 0}
                  onClick={() => onReorderSponsor(sponsor._id, 'up')}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer"
                  aria-label="Move sponsor up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={saving || idx === sortedSponsors.length - 1}
                  onClick={() => onReorderSponsor(sponsor._id, 'down')}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer"
                  aria-label="Move sponsor down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => onDeleteSponsor(sponsor._id)}
                  className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                  aria-label="Delete sponsor"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
