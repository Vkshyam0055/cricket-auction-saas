import { useEffect, useRef, useState } from 'react';
import { Download, FileSpreadsheet, Users } from 'lucide-react';

export default function PlayerExportMenu({ filteredCount, totalCount, isExporting, onExport }) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (!menuRef.current?.contains(event.target)) setIsOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  const choose = (scope) => {
    if (onExport({ scope, format: 'excel' })) setIsOpen(false);
  };

  return (
    <div className="relative" ref={menuRef}>
      <button type="button" onClick={() => setIsOpen((open) => !open)} disabled={isExporting}
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 shadow-xs transition hover:bg-emerald-100 disabled:cursor-wait disabled:opacity-60"
        title="Export players to Excel" aria-label="Export players to Excel" aria-expanded={isOpen}>
        {isExporting ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" /> : <Download size={18} strokeWidth={2.5} />}
      </button>
      {isOpen && (
        <div className="absolute right-0 z-30 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
          <p className="px-3 py-2 text-[10px] font-black uppercase tracking-widest text-slate-400">Excel export</p>
          <button type="button" onClick={() => choose('filtered')} disabled={isExporting} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-slate-50 disabled:opacity-60">
            <FileSpreadsheet size={18} className="text-emerald-600" />
            <span className="min-w-0 flex-1"><span className="block text-xs font-black text-slate-800">Filtered Players (.xlsx)</span><span className="text-[11px] font-semibold text-slate-500">Filtered ({filteredCount})</span></span>
          </button>
          <button type="button" onClick={() => choose('all')} disabled={isExporting} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-slate-50 disabled:opacity-60">
            <Users size={18} className="text-indigo-600" />
            <span className="min-w-0 flex-1"><span className="block text-xs font-black text-slate-800">All Players (.xlsx)</span><span className="text-[11px] font-semibold text-slate-500">All ({totalCount})</span></span>
          </button>
        </div>
      )}
    </div>
  );
}
