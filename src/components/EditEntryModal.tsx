import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { REPORT_STATUS_META, type ParticipantEntry, type ReportStatus } from '../types';
import { getGramPanchayatsForBlock } from '../data/santKabirNagar';
import { GramPanchayatSelect } from './GramPanchayatSelect';

interface EditEntryModalProps {
  entry: ParticipantEntry | null;
  onClose: () => void;
  onSave: (
    entry: ParticipantEntry,
    updates: {
      srNo: number;
      gramPanchayat: string;
      gramSangathan: string;
      campLocation: string;
      participantName: string;
      mobile: string;
      reportStatus: ReportStatus;
      remarks: string;
    }
  ) => Promise<void>;
}

export function EditEntryModal({ entry, onClose, onSave }: EditEntryModalProps) {
  const [srNo, setSrNo] = useState(1);
  const [gramPanchayat, setGramPanchayat] = useState('');
  const [gramSangathan, setGramSangathan] = useState('');
  const [campLocation, setCampLocation] = useState('');
  const [participantName, setParticipantName] = useState('');
  const [mobile, setMobile] = useState('');
  const [reportStatus, setReportStatus] = useState<ReportStatus>('normal');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!entry) return;
    setError(null);
    setSrNo(entry.srNo);
    setGramPanchayat(entry.gramPanchayat);
    setGramSangathan(entry.gramSangathan);
    setCampLocation(entry.campLocation);
    setParticipantName(entry.participantName);
    setMobile(entry.mobile);
    setReportStatus(entry.reportStatus);
    setRemarks(entry.remarks);
  }, [entry]);

  const gpOptions = useMemo(
    () => (entry ? getGramPanchayatsForBlock(entry.block) : []),
    [entry?.block]
  );

  if (!entry) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanMob = mobile.replace(/\D/g, '');
    if (cleanMob.length > 0 && cleanMob.length !== 10) {
      setError('मोबाइल नंबर 10 अंकों का होना चाहिए या खाली रखें।');
      return;
    }
    setSaving(true);
    try {
      await onSave(entry, {
        srNo: Number(srNo) || entry.srNo,
        gramPanchayat,
        gramSangathan,
        campLocation,
        participantName,
        mobile: cleanMob,
        reportStatus,
        remarks,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'अपडेट करने में त्रुटि आई।');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 no-print" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">प्रतिभागी रिकॉर्ड संपादित करें</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {entry.block} · {entry.anganwadiVillage}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="बंद करें"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">क्र.सं.</label>
              <input
                type="number"
                min={1}
                max={9999}
                value={srNo}
                onChange={(e) => setSrNo(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm tabular-nums focus:border-teal-700 outline-none"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                प्रतिभागी का नाम <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={participantName}
                onChange={(e) => setParticipantName(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:border-teal-700 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">मोबाइल नं. (10 अंक)</label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="9876543210"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:border-teal-700 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">ग्राम पंचायत</label>
              <GramPanchayatSelect
                value={gramPanchayat}
                onChange={setGramPanchayat}
                options={gpOptions}
                required
                placeholder="ग्राम पंचायत चुनें..."
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">ग्राम संगठन</label>
              <input
                type="text"
                maxLength={120}
                value={gramSangathan}
                onChange={(e) => setGramSangathan(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:border-teal-700 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">कैम्प का स्थान</label>
              <input
                type="text"
                required
                maxLength={160}
                value={campLocation}
                onChange={(e) => setCampLocation(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:border-teal-700 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">रिपोर्ट विवरण</label>
            <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-lg">
              {(['normal', 'abnormal', 'pending'] as ReportStatus[]).map((st) => {
                const active = reportStatus === st;
                const meta = REPORT_STATUS_META[st];
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setReportStatus(st)}
                    className={`h-9 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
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
            <textarea
              rows={2}
              maxLength={300}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="चश्मे की जरूरत, अस्पताल रेफरल, आदि..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:border-teal-700 outline-none resize-none"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              रद्द करें
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              अपडेट सेव करें
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
