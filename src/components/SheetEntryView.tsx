import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Printer,
  Save,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  BLANK_PDF_PATH,
  REPORT_STATUS_META,
  type Camp,
  type ParticipantEntry,
  type ReportStatus,
  type SheetDraftRow,
} from '../types';
import { getGramPanchayatsForBlock } from '../data/santKabirNagar';
import { GramPanchayatSelect } from './GramPanchayatSelect';
import { formatDateHi } from '../utils/export';

interface SheetEntryViewProps {
  camps: Camp[];
  entries: ParticipantEntry[];
  selectedCampId: string | null;
  onSelectCamp: (campId: string) => void;
  onNewCamp: () => void;
  onBatchSave: (camp: Camp, rows: SheetDraftRow[]) => Promise<void>;
  onEditEntry: (entry: ParticipantEntry) => void;
  onDeleteEntry: (entry: ParticipantEntry) => void;
  onExportCampExcel: (camp: Camp, campEntries: ParticipantEntry[]) => void;
  onPrintCamp: (camp: Camp, campEntries: ParticipantEntry[]) => void;
}

function makeDraftRow(camp: Camp, srNo: number): SheetDraftRow {
  return {
    rowKey: `row_${Date.now()}_${srNo}_${Math.random().toString(36).slice(2, 6)}`,
    srNo,
    gramPanchayat: camp.gramPanchayat,
    gramSangathan: camp.gramSangathan,
    campLocation: camp.campLocation,
    participantName: '',
    mobile: '',
    reportStatus: 'normal',
    remarks: '',
  };
}

export function SheetEntryView({
  camps,
  entries,
  selectedCampId,
  onSelectCamp,
  onNewCamp,
  onBatchSave,
  onEditEntry,
  onDeleteEntry,
  onExportCampExcel,
  onPrintCamp,
}: SheetEntryViewProps) {
  const activeCamp = useMemo(
    () => camps.find((c) => c.id === selectedCampId) || camps[0] || null,
    [camps, selectedCampId]
  );

  const blockGramPanchayats = useMemo(
    () => (activeCamp ? getGramPanchayatsForBlock(activeCamp.block) : []),
    [activeCamp?.block]
  );
  const gpDatalistId = activeCamp ? `gp-options-${activeCamp.id}` : 'gp-options-none';

  const campEntries = useMemo(
    () =>
      activeCamp
        ? entries
            .filter((e) => e.campId === activeCamp.id)
            .sort((a, b) => (a.srNo || 0) - (b.srNo || 0))
        : [],
    [activeCamp, entries]
  );

  const nextStartSr = useMemo(() => {
    if (campEntries.length === 0) return 1;
    const maxSr = campEntries.reduce((max, e) => (e.srNo > max ? e.srNo : max), 0);
    return maxSr + 1;
  }, [campEntries]);

  const [mode, setMode] = useState<'sheet' | 'single'>('sheet');
  const [draftRows, setDraftRows] = useState<SheetDraftRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Single-entry mobile form state
  const [singleName, setSingleName] = useState('');
  const [singleMobile, setSingleMobile] = useState('');
  const [singleGp, setSingleGp] = useState('');
  const [singleVo, setSingleVo] = useState('');
  const [singleLocation, setSingleLocation] = useState('');
  const [singleStatus, setSingleStatus] = useState<ReportStatus>('normal');
  const [singleRemarks, setSingleRemarks] = useState('');

  useEffect(() => {
    if (!activeCamp) {
      setDraftRows([]);
      return;
    }
    setError(null);
    setSuccessMsg(null);
    setDraftRows(Array.from({ length: 10 }, (_, idx) => makeDraftRow(activeCamp, nextStartSr + idx)));
    setSingleGp(activeCamp.gramPanchayat);
    setSingleVo(activeCamp.gramSangathan);
    setSingleLocation(activeCamp.campLocation);
  }, [activeCamp?.id, nextStartSr]);

  const filledCount = useMemo(
    () => draftRows.filter((r) => r.participantName.trim().length > 0).length,
    [draftRows]
  );

  const handleRowChange = <K extends keyof SheetDraftRow>(
    rowKey: string,
    field: K,
    value: SheetDraftRow[K]
  ) => {
    setDraftRows((prev) =>
      prev.map((row) => (row.rowKey === rowKey ? { ...row, [field]: value } : row))
    );
  };

  const handleAddRows = (count: number) => {
    if (!activeCamp) return;
    setDraftRows((prev) => {
      const lastSr = prev.length > 0 ? prev[prev.length - 1].srNo : nextStartSr - 1;
      const more = Array.from({ length: count }, (_, idx) => makeDraftRow(activeCamp, lastSr + 1 + idx));
      return [...prev, ...more];
    });
  };

  const handleSetAllStatus = (status: ReportStatus) => {
    setDraftRows((prev) => prev.map((r) => ({ ...r, reportStatus: status })));
  };

  const handleClearEmptyOrReset = () => {
    if (!activeCamp) return;
    setError(null);
    setDraftRows(Array.from({ length: 10 }, (_, idx) => makeDraftRow(activeCamp, nextStartSr + idx)));
  };

  const handleSaveSheet = async () => {
    if (!activeCamp) return;
    setError(null);
    setSuccessMsg(null);
    const nonEmpty = draftRows.filter((r) => r.participantName.trim().length > 0);
    if (nonEmpty.length === 0) {
      setError('कृपया कम से कम एक पंक्ति में प्रतिभागी का नाम दर्ज करें।');
      return;
    }

    setSaving(true);
    try {
      await onBatchSave(activeCamp, nonEmpty);
      setSuccessMsg(`${nonEmpty.length} प्रतिभागियों का डेटा सफलतापूर्वक क्लाउड डेटाबेस में सेव हो गया!`);
      // Rows will reset automatically as nextStartSr advances
    } catch (err) {
      setError(err instanceof Error ? err.message : 'डेटा सेव करने में त्रुटि आई।');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCamp) return;
    setError(null);
    setSuccessMsg(null);
    if (!singleName.trim()) {
      setError('कृपया प्रतिभागी का नाम दर्ज करें।');
      return;
    }
    const cleanMob = singleMobile.replace(/\D/g, '');
    if (cleanMob.length > 0 && cleanMob.length !== 10) {
      setError('मोबाइल नंबर 10 अंकों का होना चाहिए या खाली रखें।');
      return;
    }

    setSaving(true);
    try {
      await onBatchSave(activeCamp, [
        {
          rowKey: `single_${Date.now()}`,
          srNo: nextStartSr,
          gramPanchayat: singleGp.trim() || activeCamp.gramPanchayat,
          gramSangathan: singleVo.trim() || activeCamp.gramSangathan,
          campLocation: singleLocation.trim() || activeCamp.campLocation,
          participantName: singleName.trim(),
          mobile: cleanMob,
          reportStatus: singleStatus,
          remarks: singleRemarks.trim(),
        },
      ]);
      setSingleName('');
      setSingleMobile('');
      setSingleRemarks('');
      setSuccessMsg(`क्र.सं. ${nextStartSr} सफलतापूर्वक सेव हो गया!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'डेटा सेव करने में त्रुटि आई।');
    } finally {
      setSaving(false);
    }
  };

  if (camps.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
        <div className="mx-auto w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mb-4">
          <FileSpreadsheet className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-semibold text-slate-900 mb-2">शीट एंट्री शुरू करने के लिए पहले कैम्प चुनें</h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
          कैम्प बनाने के बाद आप बिल्कुल PDF प्रारूप - 3 की तरह 10, 25 या 50 प्रतिभागियों का डेटा एक साथ फीड कर पाएंगे।
        </p>
        <button
          type="button"
          onClick={onNewCamp}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-sm font-medium text-white cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          नया कैम्प जोड़ें
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Camp Picker Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex-1 max-w-2xl">
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              सक्रिय आई कैम्प चुनें (आंगनवाड़ी केंद्र / ग्राम पंचायत)
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <select
                value={activeCamp?.id || ''}
                onChange={(e) => onSelectCamp(e.target.value)}
                className="flex-1 h-10 px-3 rounded-lg border border-slate-300 text-sm font-medium text-slate-900 bg-white focus:border-teal-700 focus:ring-1 focus:ring-teal-700 outline-none"
              >
                {camps.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.block} — {c.gramPanchayat} ({c.anganwadiVillage}) · {formatDateHi(c.campDate)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={onNewCamp}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg border border-teal-700 text-teal-800 bg-teal-50/70 hover:bg-teal-100/70 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                नया कैम्प
              </button>
            </div>
          </div>

          {activeCamp && (
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={BLANK_PDF_PATH}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0"
              >
                <FileText className="w-4 h-4" />
                खाली PDF
              </a>
              <button
                type="button"
                onClick={() => onPrintCamp(activeCamp, campEntries)}
                disabled={campEntries.length === 0}
                className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                प्रिंट प्रारूप-3
              </button>
              <button
                type="button"
                onClick={() => onExportCampExcel(activeCamp, campEntries)}
                disabled={campEntries.length === 0}
                className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Excel
              </button>
            </div>
          )}
        </div>

        {activeCamp && (
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
            <span>
              <strong className="font-semibold text-slate-800">आंगनवाड़ी केंद्र:</strong> {activeCamp.anganwadiVillage}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="font-semibold text-slate-800">ब्लॉक:</strong> {activeCamp.block}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="font-semibold text-slate-800">स्थान:</strong> {activeCamp.campLocation}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              <strong className="font-semibold text-slate-800">अब तक दर्ज:</strong> {campEntries.length} प्रतिभागी
            </span>
          </div>
        )}
      </div>

      {/* Mode Switch + Feedback */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setMode('sheet')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'sheet' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            शीट एंट्री (एक साथ कई नाम)
          </button>
          <button
            type="button"
            onClick={() => setMode('single')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'single' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            एकल एंट्री (मोबाइल फॉर्म)
          </button>
        </div>

        {mode === 'sheet' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => handleAddRows(10)}
              className="h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-medium text-slate-700 cursor-pointer whitespace-nowrap"
            >
              +10 पंक्तियाँ
            </button>
            <button
              type="button"
              onClick={() => handleAddRows(25)}
              className="h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-medium text-slate-700 cursor-pointer whitespace-nowrap"
            >
              +25 पंक्तियाँ
            </button>
            <button
              type="button"
              onClick={() => handleSetAllStatus('normal')}
              className="h-8 px-3 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 font-medium text-emerald-800 cursor-pointer whitespace-nowrap"
            >
              सभी सामान्य करें
            </button>
            <button
              type="button"
              onClick={handleClearEmptyOrReset}
              className="h-8 px-3 rounded-lg border border-slate-200 bg-slate-100 hover:bg-slate-200 font-medium text-slate-600 cursor-pointer whitespace-nowrap"
            >
              रीसेट
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Batch Sheet Mode matching exact PDF प्रारूप - 3 */}
      {mode === 'sheet' && activeCamp && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/70">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                प्रारूप - 3 (Netra AI) डेटा फीडिंग शीट
              </h2>
              <p className="text-xs text-slate-500">
                केवल प्रतिभागी का नाम भरते ही पंक्ति सेव के लिए तैयार हो जाती है · मोबाइल नंबर 10 अंक (वैकल्पिक)
              </p>
            </div>
            <button
              type="button"
              onClick={handleSaveSheet}
              disabled={saving || filledCount === 0}
              className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              सेव करें ({filledCount})
            </button>
          </div>

          <div className="overflow-x-auto sheet-scroll">
            <table className="w-full min-w-[1040px] border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                  <th className="w-16 py-2.5 px-2.5 text-center border-r border-slate-200">क्र.सं.</th>
                  <th className="w-40 py-2.5 px-2.5 text-left border-r border-slate-200">ग्राम पंचायत का नाम</th>
                  <th className="w-40 py-2.5 px-2.5 text-left border-r border-slate-200">ग्राम संगठन का नाम</th>
                  <th className="w-44 py-2.5 px-2.5 text-left border-r border-slate-200">कैम्प का स्थान</th>
                  <th className="w-48 py-2.5 px-2.5 text-left border-r border-slate-200">प्रतिभागी का नाम *</th>
                  <th className="w-32 py-2.5 px-2.5 text-left border-r border-slate-200">मोबाइल नं.</th>
                  <th className="w-48 py-2.5 px-2.5 text-left border-r border-slate-200">रिपोर्ट विवरण</th>
                  <th className="w-44 py-2.5 px-2.5 text-left">टिप्पणी (वैकल्पिक)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {draftRows.map((row) => {
                  const hasName = row.participantName.trim().length > 0;
                  return (
                    <tr
                      key={row.rowKey}
                      className={hasName ? 'bg-teal-50/25' : 'hover:bg-slate-50/60'}
                    >
                      <td className="p-1.5 text-center border-r border-slate-200">
                        <input
                          type="number"
                          min={1}
                          max={9999}
                          value={row.srNo}
                          onChange={(e) => handleRowChange(row.rowKey, 'srNo', Number(e.target.value) || 1)}
                          className="w-12 h-9 text-center text-xs font-mono tabular-nums text-slate-700 bg-transparent focus:bg-white rounded border border-transparent focus:border-teal-600 outline-none"
                        />
                      </td>
                      <td className="p-1 border-r border-slate-200">
                        <input
                          type="text"
                          list={blockGramPanchayats.length > 0 ? gpDatalistId : undefined}
                          maxLength={120}
                          value={row.gramPanchayat}
                          onChange={(e) => handleRowChange(row.rowKey, 'gramPanchayat', e.target.value)}
                          placeholder="ग्राम पंचायत"
                          className="w-full h-9 px-2 text-xs text-slate-800 bg-transparent focus:bg-white rounded border border-transparent focus:border-teal-600 outline-none"
                        />
                      </td>
                      <td className="p-1 border-r border-slate-200">
                        <input
                          type="text"
                          maxLength={120}
                          value={row.gramSangathan}
                          onChange={(e) => handleRowChange(row.rowKey, 'gramSangathan', e.target.value)}
                          placeholder="ग्राम संगठन"
                          className="w-full h-9 px-2 text-xs text-slate-800 bg-transparent focus:bg-white rounded border border-transparent focus:border-teal-600 outline-none"
                        />
                      </td>
                      <td className="p-1 border-r border-slate-200">
                        <input
                          type="text"
                          maxLength={160}
                          value={row.campLocation}
                          onChange={(e) => handleRowChange(row.rowKey, 'campLocation', e.target.value)}
                          placeholder="कैम्प का स्थान"
                          className="w-full h-9 px-2 text-xs text-slate-800 bg-transparent focus:bg-white rounded border border-transparent focus:border-teal-600 outline-none"
                        />
                      </td>
                      <td className="p-1 border-r border-slate-200">
                        <input
                          type="text"
                          maxLength={120}
                          value={row.participantName}
                          onChange={(e) => handleRowChange(row.rowKey, 'participantName', e.target.value)}
                          placeholder="पूरा नाम लिखें"
                          className="w-full h-9 px-2 text-sm font-medium text-slate-900 bg-white/70 focus:bg-white rounded border border-slate-200 focus:border-teal-600 outline-none"
                        />
                      </td>
                      <td className="p-1 border-r border-slate-200">
                        <input
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          value={row.mobile}
                          onChange={(e) =>
                            handleRowChange(row.rowKey, 'mobile', e.target.value.replace(/\D/g, '').slice(0, 10))
                          }
                          placeholder="10 अंक"
                          className="w-full h-9 px-2 text-xs font-mono tabular-nums text-slate-900 bg-transparent focus:bg-white rounded border border-transparent focus:border-teal-600 outline-none"
                        />
                      </td>
                      <td className="p-1 border-r border-slate-200">
                        <div className="grid grid-cols-3 gap-1">
                          {(['normal', 'abnormal', 'pending'] as ReportStatus[]).map((st) => {
                            const active = row.reportStatus === st;
                            const label = st === 'normal' ? 'सामान्य' : st === 'abnormal' ? 'असामान्य' : 'लंबित';
                            const activeClass =
                              st === 'normal'
                                ? 'bg-emerald-700 text-white'
                                : st === 'abnormal'
                                ? 'bg-red-700 text-white'
                                : 'bg-amber-600 text-white';
                            return (
                              <button
                                key={st}
                                type="button"
                                onClick={() => handleRowChange(row.rowKey, 'reportStatus', st)}
                                className={`h-8 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                                  active ? activeClass : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="p-1">
                        <input
                          type="text"
                          maxLength={300}
                          value={row.remarks}
                          onChange={(e) => handleRowChange(row.rowKey, 'remarks', e.target.value)}
                          placeholder="रेफरल / नोट"
                          className="w-full h-9 px-2 text-xs text-slate-700 bg-transparent focus:bg-white rounded border border-transparent focus:border-teal-600 outline-none"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-600 tabular-nums">
              तैयार पंक्तियाँ: <strong className="text-slate-900">{filledCount}</strong> / {draftRows.length}
            </p>
            <button
              type="button"
              onClick={handleSaveSheet}
              disabled={saving || filledCount === 0}
              className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-sm font-medium text-white transition-colors cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              सभी {filledCount} एंट्री सेव करें
            </button>
          </div>

          {blockGramPanchayats.length > 0 && (
            <datalist id={gpDatalistId}>
              {blockGramPanchayats.map((gp) => (
                <option key={gp} value={gp} />
              ))}
            </datalist>
          )}
        </div>
      )}

      {/* Single Mobile-Friendly Entry Form */}
      {mode === 'single' && activeCamp && (
        <form onSubmit={handleSaveSingle} className="bg-white border border-slate-200 rounded-xl p-6 max-w-2xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">नई प्रतिभागी एंट्री (क्र.सं. {nextStartSr})</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                प्रतिभागी का नाम <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={singleName}
                onChange={(e) => setSingleName(e.target.value)}
                placeholder="प्रतिभागी का पूरा नाम"
                className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm focus:border-teal-700 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">मोबाइल नं. (10 अंक)</label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={singleMobile}
                onChange={(e) => setSingleMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="9876543210"
                className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:border-teal-700 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">ग्राम पंचायत</label>
              <GramPanchayatSelect
                value={singleGp}
                onChange={setSingleGp}
                options={blockGramPanchayats}
                placeholder="ग्राम पंचायत चुनें..."
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">ग्राम संगठन</label>
              <input
                type="text"
                maxLength={120}
                value={singleVo}
                onChange={(e) => setSingleVo(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:border-teal-700 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">कैम्प का स्थान</label>
              <input
                type="text"
                maxLength={160}
                value={singleLocation}
                onChange={(e) => setSingleLocation(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:border-teal-700 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">रिपोर्ट विवरण</label>
            <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-lg">
              {(['normal', 'abnormal', 'pending'] as ReportStatus[]).map((st) => {
                const active = singleStatus === st;
                const meta = REPORT_STATUS_META[st];
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setSingleStatus(st)}
                    className={`h-10 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                      active
                        ? `bg-white ${meta.textClass} shadow-sm ring-1 ${meta.ringClass}`
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {meta.labelHi}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">टिप्पणी / रेफरल नोट</label>
            <input
              type="text"
              maxLength={300}
              value={singleRemarks}
              onChange={(e) => setSingleRemarks(e.target.value)}
              placeholder="चश्मा / PHC रेफरल / आदि"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:border-teal-700 outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 h-11 px-6 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-sm font-medium text-white cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
            एंट्री सेव करें
          </button>
        </form>
      )}

      {/* Saved Entries for the active camp */}
      {activeCamp && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                इस कैम्प में सेव किए गए रिकॉर्ड ({campEntries.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeCamp.gramPanchayat} · {activeCamp.anganwadiVillage}
              </p>
            </div>
          </div>
          {campEntries.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              इस कैम्प में अभी कोई प्रतिभागी सेव नहीं हुआ है। ऊपर शीट में नाम भरकर "सेव करें" दबाएँ।
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                    <th className="py-2.5 px-3 text-center">क्र.सं.</th>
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
                  {campEntries.map((row) => {
                    const meta = REPORT_STATUS_META[row.reportStatus];
                    return (
                      <tr key={row.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums text-xs text-slate-600">
                          {row.srNo}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700">{row.gramPanchayat}</td>
                        <td className="py-2.5 px-3 text-slate-600">{row.gramSangathan || '—'}</td>
                        <td className="py-2.5 px-3 text-slate-600 max-w-[180px] truncate">{row.campLocation}</td>
                        <td className="py-2.5 px-3 font-medium text-slate-900">
                          {row.participantName}
                          {row.remarks && <div className="text-xs font-normal text-slate-500">{row.remarks}</div>}
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-xs text-slate-700">
                          {row.mobile || '—'}
                        </td>
                        <td className={`py-2.5 px-3 text-xs font-semibold ${meta.textClass}`}>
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
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
