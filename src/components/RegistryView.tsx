import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, FileSpreadsheet, Pencil, Printer, Search, Trash2 } from 'lucide-react';
import { REPORT_STATUS_META, type ParticipantEntry, type ReportStatus } from '../types';
import { getGramPanchayatsForBlock, SKN_BLOCKS } from '../data/santKabirNagar';
import { formatDateHi } from '../utils/export';

interface RegistryViewProps {
  entries: ParticipantEntry[];
  statusFilter: ReportStatus | 'all';
  onStatusFilterChange: (status: ReportStatus | 'all') => void;
  onEditEntry: (entry: ParticipantEntry) => void;
  onDeleteEntry: (entry: ParticipantEntry) => void;
  onExportExcel: (filtered: ParticipantEntry[]) => void;
  onExportCSV: (filtered: ParticipantEntry[]) => void;
  onPrintFiltered: (filtered: ParticipantEntry[]) => void;
}

const PAGE_SIZE = 25;

export function RegistryView({
  entries,
  statusFilter,
  onStatusFilterChange,
  onEditEntry,
  onDeleteEntry,
  onExportExcel,
  onExportCSV,
  onPrintFiltered,
}: RegistryViewProps) {
  const [search, setSearch] = useState('');
  const [blockFilter, setBlockFilter] = useState('all');
  const [gpFilter, setGpFilter] = useState('all');
  const [page, setPage] = useState(1);

  const uniqueBlocks = useMemo(() => {
    const set = new Set<string>(SKN_BLOCKS);
    entries.forEach((e) => {
      if (e.block) set.add(e.block);
    });
    return Array.from(set);
  }, [entries]);

  const availableGps = useMemo(() => {
    if (blockFilter === 'all') {
      return Array.from(new Set(entries.map((e) => e.gramPanchayat).filter(Boolean))).sort();
    }
    const preset = getGramPanchayatsForBlock(blockFilter);
    const fromEntries = entries
      .filter((e) => e.block === blockFilter && e.gramPanchayat)
      .map((e) => e.gramPanchayat);
    return Array.from(new Set([...preset, ...fromEntries])).sort();
  }, [blockFilter, entries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      if (statusFilter !== 'all' && e.reportStatus !== statusFilter) return false;
      if (blockFilter !== 'all' && e.block !== blockFilter) return false;
      if (gpFilter !== 'all' && e.gramPanchayat !== gpFilter) return false;
      if (q) {
        const hay = `${e.participantName} ${e.mobile} ${e.gramPanchayat} ${e.gramSangathan} ${e.campLocation} ${e.anganwadiVillage} ${e.block}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [entries, search, statusFilter, blockFilter, gpFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  const counts = useMemo(
    () => ({
      all: entries.length,
      normal: entries.filter((e) => e.reportStatus === 'normal').length,
      abnormal: entries.filter((e) => e.reportStatus === 'abnormal').length,
      pending: entries.filter((e) => e.reportStatus === 'pending').length,
    }),
    [entries]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">सभी प्रतिभागी रिकॉर्ड</h1>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            कुल {entries.length} रिकॉर्ड · फ़िल्टर परिणाम: {filtered.length}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => onPrintFiltered(filtered)}
            className="inline-flex items-center gap-2 h-10 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            प्रिंट प्रारूप-3
          </button>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => onExportCSV(filtered)}
            className="inline-flex items-center gap-2 h-10 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            CSV डाउनलोड
          </button>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => onExportExcel(filtered)}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-xs font-medium text-white cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Excel (.xlsx)
          </button>
        </div>
      </div>

      {/* Filters bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="नाम, मोबाइल नंबर, ग्राम पंचायत या ग्राम संगठन से खोजें..."
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-teal-700 outline-none"
            />
          </div>

          <select
            value={blockFilter}
            onChange={(e) => {
              setBlockFilter(e.target.value);
              setGpFilter('all');
              setPage(1);
            }}
            className="h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-800 bg-white focus:border-teal-700 outline-none min-w-[200px]"
          >
            <option value="all">सभी ब्लॉक ({uniqueBlocks.length})</option>
            {uniqueBlocks.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <select
            value={gpFilter}
            onChange={(e) => {
              setGpFilter(e.target.value);
              setPage(1);
            }}
            disabled={availableGps.length === 0}
            className="h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-800 bg-white disabled:bg-slate-50 disabled:text-slate-400 focus:border-teal-700 outline-none min-w-[200px]"
          >
            <option value="all">सभी ग्राम पंचायत ({availableGps.length})</option>
            {availableGps.map((gp) => (
              <option key={gp} value={gp}>
                {gp}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {([
            { id: 'all', label: `सभी (${counts.all})` },
            { id: 'normal', label: `सामान्य (${counts.normal})` },
            { id: 'abnormal', label: `असामान्य (${counts.abnormal})` },
            { id: 'pending', label: `लंबित (${counts.pending})` },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                onStatusFilterChange(tab.id);
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === tab.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[920px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-3 text-center w-14">क्र.सं.</th>
                <th className="py-2.5 px-3 text-left">दिनांक</th>
                <th className="py-2.5 px-3 text-left">ब्लॉक</th>
                <th className="py-2.5 px-3 text-left">ग्राम पंचायत</th>
                <th className="py-2.5 px-3 text-left">ग्राम संगठन</th>
                <th className="py-2.5 px-3 text-left">कैम्प स्थान</th>
                <th className="py-2.5 px-3 text-left">प्रतिभागी का नाम</th>
                <th className="py-2.5 px-3 text-left">मोबाइल नं.</th>
                <th className="py-2.5 px-3 text-left">रिपोर्ट</th>
                <th className="py-2.5 px-3 text-right">कार्य</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 px-4 text-center text-sm text-slate-500">
                    कोई रिकॉर्ड नहीं मिला। कृपया फ़िल्टर बदलें या नई डेटा एंट्री करें।
                  </td>
                </tr>
              ) : (
                pageRows.map((row, idx) => {
                  const meta = REPORT_STATUS_META[row.reportStatus];
                  const globalIdx = (safePage - 1) * PAGE_SIZE + idx + 1;
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums text-xs text-slate-500">
                        {globalIdx}
                      </td>
                      <td className="py-2.5 px-3 tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {formatDateHi(row.campDate)}
                      </td>
                      <td className="py-2.5 px-3 text-xs font-medium text-slate-700 whitespace-nowrap">
                        {row.block}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="text-slate-900 font-medium">{row.gramPanchayat}</div>
                        <div className="text-xs text-slate-500">{row.anganwadiVillage}</div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{row.gramSangathan || '—'}</td>
                      <td className="py-2.5 px-3 text-slate-600 max-w-[160px] truncate">{row.campLocation}</td>
                      <td className="py-2.5 px-3 font-medium text-slate-900">
                        {row.participantName}
                        {row.remarks && <div className="text-xs font-normal text-slate-500">{row.remarks}</div>}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        {row.mobile || '—'}
                      </td>
                      <td className={`py-2.5 px-3 text-xs font-semibold whitespace-nowrap ${meta.textClass}`}>
                        {meta.labelHi}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onEditEntry(row)}
                          title="संपादित करें"
                          className="p-1.5 text-slate-500 hover:text-teal-700 rounded cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(row)}
                          title="हटाएँ"
                          className="p-1.5 text-slate-500 hover:text-red-700 rounded cursor-pointer ml-1"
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

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between text-xs text-slate-600">
            <span className="tabular-nums">
              पृष्ठ {safePage} / {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                पिछला
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                अगला
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
