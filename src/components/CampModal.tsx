import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import type { Camp } from '../types';
import { DEFAULT_DISTRICT_NAME, getGramPanchayatsForBlock } from '../data/santKabirNagar';
import { GramPanchayatSelect } from './GramPanchayatSelect';
import { todayIso } from '../utils/export';

interface CampModalProps {
  open: boolean;
  onClose: () => void;
  defaultDistrict: string;
  blocks: string[];
  editingCamp?: Camp | null;
  onSubmit: (values: {
    district: string;
    block: string;
    gramPanchayat: string;
    anganwadiVillage: string;
    gramSangathan: string;
    campLocation: string;
    campDate: string;
  }) => Promise<void>;
}

export function CampModal({
  open,
  onClose,
  defaultDistrict,
  blocks,
  editingCamp,
  onSubmit,
}: CampModalProps) {
  const [district, setDistrict] = useState(defaultDistrict || '');
  const [block, setBlock] = useState('');
  const [customBlock, setCustomBlock] = useState('');
  const [gramPanchayat, setGramPanchayat] = useState('');
  const [anganwadiVillage, setAnganwadiVillage] = useState('');
  const [gramSangathan, setGramSangathan] = useState('');
  const [campLocation, setCampLocation] = useState('');
  const [campDate, setCampDate] = useState(todayIso());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingCamp) {
      setDistrict(editingCamp.district);
      if (blocks.includes(editingCamp.block)) {
        setBlock(editingCamp.block);
        setCustomBlock('');
      } else {
        setBlock(blocks.length > 0 ? '__other__' : editingCamp.block);
        setCustomBlock(editingCamp.block);
      }
      setGramPanchayat(editingCamp.gramPanchayat);
      setAnganwadiVillage(editingCamp.anganwadiVillage);
      setGramSangathan(editingCamp.gramSangathan);
      setCampLocation(editingCamp.campLocation);
      setCampDate(editingCamp.campDate);
    } else {
      setDistrict(defaultDistrict || DEFAULT_DISTRICT_NAME);
      setBlock(blocks.length > 0 ? blocks[0] : '');
      setCustomBlock('');
      setGramPanchayat('');
      setAnganwadiVillage('');
      setGramSangathan('');
      setCampLocation('');
      setCampDate(todayIso());
    }
  }, [open, editingCamp, defaultDistrict, blocks]);

  const resolvedBlockForOptions = block === '__other__' ? customBlock.trim() : block.trim();
  const gramPanchayatOptions = useMemo(
    () => getGramPanchayatsForBlock(resolvedBlockForOptions),
    [resolvedBlockForOptions]
  );

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const resolvedBlock = block === '__other__' ? customBlock.trim() : block.trim();
    if (!district.trim() || !resolvedBlock || !gramPanchayat.trim() || !anganwadiVillage.trim() || !campLocation.trim()) {
      setError('कृपया जिला, ब्लॉक, ग्राम पंचायत, आंगनवाड़ी केंद्र/ग्राम और कैम्प का स्थान भरें।');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        district: district.trim(),
        block: resolvedBlock,
        gramPanchayat: gramPanchayat.trim(),
        anganwadiVillage: anganwadiVillage.trim(),
        gramSangathan: gramSangathan.trim(),
        campLocation: campLocation.trim(),
        campDate,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'कैम्प सेव करने में त्रुटि आई।');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 no-print" role="dialog" aria-modal="true">
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {editingCamp ? 'कैम्प विवरण संपादित करें' : 'नया आई कैम्प जोड़ें (प्रारूप - 3)'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              आंगनवाड़ी केंद्र व ग्राम पंचायत की मुख्य जानकारी एक बार दर्ज करें
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="बंद करें"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                जिला (District) <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="जैसे: लखनऊ / वाराणसी"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-teal-700 focus:ring-1 focus:ring-teal-700 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                ब्लॉक (Block) <span className="text-red-600">*</span>
              </label>
              {blocks.length > 0 ? (
                <select
                  value={block}
                  onChange={(e) => {
                    const nextBlock = e.target.value;
                    setBlock(nextBlock);
                    const nextOpts = getGramPanchayatsForBlock(nextBlock);
                    if (nextBlock !== '__other__' && nextOpts.length > 0 && !nextOpts.includes(gramPanchayat)) {
                      setGramPanchayat('');
                    }
                  }}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:border-teal-700 focus:ring-1 focus:ring-teal-700 outline-none"
                >
                  {blocks.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                  <option value="__other__">अन्य ब्लॉक लिखें...</option>
                </select>
              ) : (
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={block}
                  onChange={(e) => setBlock(e.target.value)}
                  placeholder="ब्लॉक का नाम दर्ज करें"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-teal-700 focus:ring-1 focus:ring-teal-700 outline-none"
                />
              )}
            </div>
          </div>

          {blocks.length > 0 && block === '__other__' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                अन्य ब्लॉक का नाम <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={customBlock}
                onChange={(e) => setCustomBlock(e.target.value)}
                placeholder="ब्लॉक का नाम लिखें"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-teal-700 focus:ring-1 focus:ring-teal-700 outline-none"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                ग्राम पंचायत का नाम <span className="text-red-600">*</span>
                {gramPanchayatOptions.length > 0 && (
                  <span className="text-slate-400 font-normal ml-1 tabular-nums">
                    ({gramPanchayatOptions.length})
                  </span>
                )}
              </label>
              <GramPanchayatSelect
                value={gramPanchayat}
                onChange={setGramPanchayat}
                options={gramPanchayatOptions}
                required
                placeholder="ग्राम पंचायत चुनें या खोजें..."
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                आंगनवाड़ी केंद्र / ग्राम <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={anganwadiVillage}
                onChange={(e) => setAnganwadiVillage(e.target.value)}
                placeholder="जैसे: रामपुर केंद्र-1"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-teal-700 focus:ring-1 focus:ring-teal-700 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                ग्राम संगठन का नाम (डिफ़ॉल्ट)
              </label>
              <input
                type="text"
                maxLength={120}
                value={gramSangathan}
                onChange={(e) => setGramSangathan(e.target.value)}
                placeholder="जैसे: उन्नति ग्राम संगठन"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-teal-700 focus:ring-1 focus:ring-teal-700 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                कैम्प दिनांक <span className="text-red-600">*</span>
              </label>
              <input
                type="date"
                required
                value={campDate}
                onChange={(e) => setCampDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:ring-1 focus:ring-teal-700 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              कैम्प का स्थान <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={160}
              value={campLocation}
              onChange={(e) => setCampLocation(e.target.value)}
              placeholder="जैसे: प्राथमिक विद्यालय परिसर / पंचायत भवन"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-teal-700 focus:ring-1 focus:ring-teal-700 outline-none"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              रद्द करें
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {editingCamp ? 'परिवर्तन सेव करें' : 'कैम्प बनाएँ और डेटा भरें'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
