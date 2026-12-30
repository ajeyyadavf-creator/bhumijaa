import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { Camp, ParticipantEntry } from '../types';
import { SKN_BLOCKS } from '../data/santKabirNagar';
import { formatDateHi } from '../utils/export';

interface CampsViewProps {
  camps: Camp[];
  entries: ParticipantEntry[];
  onNewCamp: () => void;
  onEditCamp: (camp: Camp) => void;
  onDeleteCamp: (camp: Camp) => void;
  onOpenCampSheet: (campId: string) => void;
  onExportCampExcel: (camp: Camp, campEntries: ParticipantEntry[]) => void;
}

export function CampsView({
  camps,
  entries,
  onNewCamp,
  onEditCamp,
  onDeleteCamp,
  onOpenCampSheet,
  onExportCampExcel,
}: CampsViewProps) {
  const [search, setSearch] = useState('');
  const [blockFilter, setBlockFilter] = useState('all');

  const blocks = useMemo(() => {
    const set = new Set<string>(SKN_BLOCKS);
    camps.forEach((c) => {
      if (c.block) set.add(c.block);
    });
    return Array.from(set);
  }, [camps]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return camps.filter((c) => {
      if (blockFilter !== 'all' && c.block !== blockFilter) return false;
      if (q) {
        const hay = `${c.block} ${c.gramPanchayat} ${c.anganwadiVillage} ${c.gramSangathan} ${c.campLocation} ${c.ownerName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [camps, search, blockFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">कैम्प प्रबंधन (Camps)</h1>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            कुल {camps.length} आंगनवाड़ी आई कैम्प · {blocks.length} ब्लॉक
          </p>
        </div>
        <button
          type="button"
          onClick={onNewCamp}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-sm font-medium text-white cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          नया कैम्प जोड़ें
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ग्राम पंचायत, आंगनवाड़ी केंद्र या स्थान खोजें..."
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm focus:border-teal-700 outline-none"
          />
        </div>
        <select
          value={blockFilter}
          onChange={(e) => setBlockFilter(e.target.value)}
          className="h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white focus:border-teal-700 outline-none min-w-[180px]"
        >
          <option value="all">सभी ब्लॉक ({blocks.length})</option>
          {blocks.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[860px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4 text-left">दिनांक</th>
                <th className="py-2.5 px-4 text-left">ब्लॉक / जिला</th>
                <th className="py-2.5 px-4 text-left">ग्राम पंचायत / आंगनवाड़ी</th>
                <th className="py-2.5 px-4 text-left">कैम्प स्थान</th>
                <th className="py-2.5 px-4 text-left">ऑपरेटर</th>
                <th className="py-2.5 px-4 text-right">कुल</th>
                <th className="py-2.5 px-4 text-right">सामान्य</th>
                <th className="py-2.5 px-4 text-right">असामान्य</th>
                <th className="py-2.5 px-4 text-right">कार्य</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 px-4 text-center text-sm text-slate-500">
                    कोई कैम्प नहीं मिला। नया कैम्प जोड़कर डेटा एंट्री शुरू करें।
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const ce = entries.filter((e) => e.campId === c.id);
                  const total = ce.length > 0 ? ce.length : c.totalEntries;
                  const normal = ce.length > 0 ? ce.filter((e) => e.reportStatus === 'normal').length : c.normalCount;
                  const abnormal = ce.length > 0 ? ce.filter((e) => e.reportStatus === 'abnormal').length : c.abnormalCount;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {formatDateHi(c.campDate)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{c.block}</div>
                        <div className="text-xs text-slate-500">{c.district}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{c.gramPanchayat}</div>
                        <div className="text-xs text-slate-500">{c.anganwadiVillage}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-[200px] truncate">{c.campLocation}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{c.ownerName}</td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold text-slate-900">{total}</td>
                      <td className="py-3 px-4 text-right tabular-nums font-medium text-emerald-700">{normal}</td>
                      <td className="py-3 px-4 text-right tabular-nums font-medium text-red-700">{abnormal}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenCampSheet(c.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-md cursor-pointer mr-1.5"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                          शीट
                        </button>
                        <button
                          type="button"
                          onClick={() => onExportCampExcel(c, ce)}
                          disabled={ce.length === 0}
                          title="Excel डाउनलोड"
                          className="p-1.5 text-slate-500 hover:text-teal-700 disabled:opacity-40 rounded cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditCamp(c)}
                          title="संपादित करें"
                          className="p-1.5 text-slate-500 hover:text-teal-700 rounded cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCamp(c)}
                          title="हटाएँ"
                          className="p-1.5 text-slate-500 hover:text-red-700 rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
