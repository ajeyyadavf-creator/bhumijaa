import React, { useEffect, useState } from 'react';
import { Check, Copy, FileText, Loader2, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import {
  BLANK_PDF_PATH,
  BOOTSTRAP_ADMIN_EMAIL,
  type AdminRecord,
  type DistrictSettings,
} from '../types';
import {
  DEFAULT_DISTRICT_NAME,
  DEFAULT_STATE_NAME,
  SKN_BLOCKS,
  TOTAL_SKN_GRAM_PANCHAYATS,
} from '../data/santKabirNagar';

interface SettingsViewProps {
  currentUserUid: string;
  currentUserEmail: string;
  isAdmin: boolean;
  settings: DistrictSettings | null;
  admins: AdminRecord[];
  onSaveSettings: (payload: { districtName: string; stateName: string; blocks: string[] }) => Promise<void>;
  onAddAdmin: (payload: { uid: string; email: string; name: string }) => Promise<void>;
  onRemoveAdmin: (uid: string) => Promise<void>;
}

export function SettingsView({
  currentUserUid,
  currentUserEmail,
  isAdmin,
  settings,
  admins,
  onSaveSettings,
  onAddAdmin,
  onRemoveAdmin,
}: SettingsViewProps) {
  const [districtName, setDistrictName] = useState(settings?.districtName || DEFAULT_DISTRICT_NAME);
  const [stateName, setStateName] = useState(settings?.stateName || DEFAULT_STATE_NAME);
  const [blocks, setBlocks] = useState<string[]>(settings?.blocks?.length ? settings.blocks : SKN_BLOCKS);
  const [newBlock, setNewBlock] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);
  const [settingsErr, setSettingsErr] = useState<string | null>(null);

  const [adminUid, setAdminUid] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminName, setAdminName] = useState('');
  const [addingAdmin, setAddingAdmin] = useState(false);
  const [adminErr, setAdminErr] = useState<string | null>(null);
  const [adminMsg, setAdminMsg] = useState<string | null>(null);
  const [copiedUid, setCopiedUid] = useState(false);

  useEffect(() => {
    setDistrictName(settings?.districtName || DEFAULT_DISTRICT_NAME);
    setStateName(settings?.stateName || DEFAULT_STATE_NAME);
    setBlocks(settings?.blocks?.length ? settings.blocks : SKN_BLOCKS);
  }, [settings]);

  const handleCopyUid = async () => {
    try {
      await navigator.clipboard.writeText(currentUserUid);
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 1800);
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  const handleAddBlock = () => {
    const val = newBlock.trim();
    if (!val) return;
    if (blocks.length >= 40) {
      setSettingsErr('अधिकतम 40 ब्लॉक ही जोड़े जा सकते हैं।');
      return;
    }
    if (!blocks.includes(val)) {
      setBlocks((prev) => [...prev, val]);
    }
    setNewBlock('');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsErr(null);
    setSettingsMsg(null);
    if (!districtName.trim()) {
      setSettingsErr('कृपया जिला का नाम लिखें।');
      return;
    }
    setSavingSettings(true);
    try {
      await onSaveSettings({
        districtName: districtName.trim(),
        stateName: stateName.trim(),
        blocks,
      });
      setSettingsMsg('जिला सेटिंग्स सफलतापूर्वक सेव हो गईं।');
    } catch (err) {
      setSettingsErr(err instanceof Error ? err.message : 'सेटिंग्स सेव नहीं हो सकीं।');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminErr(null);
    setAdminMsg(null);
    setAddingAdmin(true);
    try {
      await onAddAdmin({ uid: adminUid.trim(), email: adminEmail.trim(), name: adminName.trim() });
      setAdminUid('');
      setAdminEmail('');
      setAdminName('');
      setAdminMsg('नया जिला एडमिन जोड़ा गया।');
    } catch (err) {
      setAdminErr(err instanceof Error ? err.message : 'एडमिन जोड़ने में त्रुटि आई।');
    } finally {
      setAddingAdmin(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">जिला सेटिंग्स व संदर्भ</h1>
        <p className="text-xs text-slate-500 mt-1">
          ब्लॉक सूची मानकीकरण, जिला एडमिन एक्सेस और प्रारूप - 3 खाली फॉर्म
        </p>
      </div>

      {/* Operator Account Info Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">आपकी खाता जानकारी</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {currentUserEmail} · भूमिका: {isAdmin ? 'जिला एडमिन (समस्त जिला डेटा)' : 'ब्लॉक / कैम्प ऑपरेटर'}
            </p>
          </div>
          <a
            href={BLANK_PDF_PATH}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap"
          >
            <FileText className="w-4 h-4" />
            मूल खाली PDF फॉर्म देखें
          </a>
        </div>

        <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
          <span className="text-slate-600 font-medium">आपकी User UID:</span>
          <code className="font-mono text-slate-800 bg-slate-100 px-2.5 py-1 rounded break-all">
            {currentUserUid}
          </code>
          <button
            type="button"
            onClick={handleCopyUid}
            className="inline-flex items-center gap-1 text-teal-700 hover:text-teal-900 font-medium cursor-pointer self-start sm:self-auto"
          >
            {copiedUid ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedUid ? 'कॉपी हो गया' : 'कॉपी करें'}
          </button>
        </div>
      </div>

      {/* District Configuration (Admin Editable) */}
      <form onSubmit={handleSaveSettings} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">जिला और ब्लॉक सूची</h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              संत कबीर नगर के सभी 9 विकास खंड और {TOTAL_SKN_GRAM_PANCHAYATS} ग्राम पंचायतें पहले से जोड़ी गई हैं।
            </p>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setDistrictName(DEFAULT_DISTRICT_NAME);
                setStateName(DEFAULT_STATE_NAME);
                setBlocks(SKN_BLOCKS);
              }}
              className="h-8 px-3 rounded-lg border border-teal-700/40 bg-teal-50 hover:bg-teal-100 text-xs font-medium text-teal-800 cursor-pointer whitespace-nowrap"
            >
              संत कबीर नगर के 9 ब्लॉक रीसेट करें
            </button>
          )}
        </div>

        {settingsErr && (
          <div className="px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">{settingsErr}</div>
        )}
        {settingsMsg && (
          <div className="px-4 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
            {settingsMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">जिला का नाम (District Name)</label>
            <input
              type="text"
              disabled={!isAdmin}
              maxLength={100}
              value={districtName}
              onChange={(e) => setDistrictName(e.target.value)}
              placeholder="जैसे: सीतापुर / प्रयागराज"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 disabled:bg-slate-50 text-sm focus:border-teal-700 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">राज्य (State)</label>
            <input
              type="text"
              disabled={!isAdmin}
              maxLength={100}
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              placeholder="जैसे: उत्तर प्रदेश"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 disabled:bg-slate-50 text-sm focus:border-teal-700 outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-2">
            विकास खंड / ब्लॉक सूची ({blocks.length} / 40)
          </label>
          {isAdmin && (
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                maxLength={100}
                value={newBlock}
                onChange={(e) => setNewBlock(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddBlock();
                  }
                }}
                placeholder="नया ब्लॉक जोड़ें (जैसे: सदर, बिसवां...)"
                className="flex-1 h-10 px-3 rounded-lg border border-slate-300 text-sm focus:border-teal-700 outline-none"
              />
              <button
                type="button"
                onClick={handleAddBlock}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-sm font-medium text-slate-800 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                जोड़ें
              </button>
            </div>
          )}

          {blocks.length === 0 ? (
            <p className="text-xs text-slate-500 py-2">
              अभी कोई ब्लॉक सूची नहीं बनाई गई है। ऑपरेटर सीधे ब्लॉक का नाम लिख सकते हैं।
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {blocks.map((b) => (
                <span
                  key={b}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-medium text-slate-800"
                >
                  {b}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setBlocks((prev) => prev.filter((item) => item !== b))}
                      aria-label={`${b} हटाएँ`}
                      className="text-slate-500 hover:text-red-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </span>
              ))}
            </div>
          )}
        </div>

        {isAdmin && (
          <div className="pt-2 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-sm font-medium text-white cursor-pointer"
            >
              {savingSettings && <Loader2 className="w-4 h-4 animate-spin" />}
              जिला सेटिंग्स सेव करें
            </button>
          </div>
        )}
      </form>

      {/* Admin Access Management */}
      {isAdmin && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-teal-700 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">जिला एडमिन अधिकार (RBAC)</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                जिला एडमिन पूरे जिले के सभी ब्लॉकों के डेटा को देख, संपादित और Excel में डाउनलोड कर सकते हैं। अन्य ऑपरेटर केवल अपने कैम्प का डेटा देख पाते हैं।
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden text-sm">
            <div className="px-4 py-3 bg-slate-50 flex items-center justify-between gap-3">
              <div>
                <div className="font-medium text-slate-900">मुख्य जिला एडमिन (Primary)</div>
                <div className="text-xs text-slate-600">{BOOTSTRAP_ADMIN_EMAIL}</div>
              </div>
              <span className="text-xs font-medium text-teal-800">स्थायी अधिकार</span>
            </div>
            {admins.map((a) => (
              <div key={a.uid} className="px-4 py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-medium text-slate-900">{a.name}</div>
                  <div className="text-xs text-slate-500">
                    {a.email} · <span className="font-mono">{a.uid}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveAdmin(a.uid)}
                  className="p-1.5 text-slate-500 hover:text-red-700 rounded cursor-pointer"
                  title="हटाएँ"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddAdminSubmit} className="pt-2 space-y-3">
            <h3 className="text-xs font-semibold text-slate-700">अन्य जिला/ब्लॉक अधिकारी को एडमिन बनाएँ</h3>
            {adminErr && (
              <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{adminErr}</div>
            )}
            {adminMsg && (
              <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                {adminMsg}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={adminUid}
                onChange={(e) => setAdminUid(e.target.value)}
                placeholder="User UID (सेटिंग्स से लें)"
                className="h-10 px-3 rounded-lg border border-slate-300 text-xs font-mono focus:border-teal-700 outline-none"
              />
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="ईमेल पता"
                className="h-10 px-3 rounded-lg border border-slate-300 text-sm focus:border-teal-700 outline-none"
              />
              <input
                type="text"
                required
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                placeholder="अधिकारी का नाम"
                className="h-10 px-3 rounded-lg border border-slate-300 text-sm focus:border-teal-700 outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={addingAdmin}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-lg border border-teal-700 text-teal-800 bg-teal-50 hover:bg-teal-100 text-xs font-medium cursor-pointer"
            >
              {addingAdmin && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              एडमिन अधिकार दें
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
