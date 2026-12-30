import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  ClipboardList,
  Eye,
  FileSpreadsheet,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Settings,
  Tent,
  X,
} from 'lucide-react';
import { auth, googleProvider, testConnection } from './firebase/config';
import {
  addAdminRecord,
  batchAddEntries,
  checkUserIsAdmin,
  createCamp,
  deleteCampAndEntries,
  deleteParticipantEntry,
  fetchAdmins,
  fetchCamps,
  fetchDistrictSettings,
  fetchEntries,
  removeAdminRecord,
  saveDistrictSettings,
  updateCampDetails,
  updateParticipantEntry,
} from './firebase/service';
import type {
  AdminRecord,
  Camp,
  DistrictSettings,
  NavTab,
  ParticipantEntry,
  ReportStatus,
  SheetDraftRow,
} from './types';
import { DEFAULT_DISTRICT_NAME, mergeDistrictBlocks } from './data/santKabirNagar';
import { exportEntriesToCSV, exportEntriesToExcel } from './utils/export';
import { LoginView } from './components/LoginView';
import { DashboardView } from './components/DashboardView';
import { SheetEntryView } from './components/SheetEntryView';
import { RegistryView } from './components/RegistryView';
import { CampsView } from './components/CampsView';
import { SettingsView } from './components/SettingsView';
import { CampModal } from './components/CampModal';
import { EditEntryModal } from './components/EditEntryModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { PrintFormView } from './components/PrintFormView';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'डैशबोर्ड', icon: LayoutDashboard },
  { id: 'sheet-entry', label: 'शीट डेटा एंट्री', icon: FileSpreadsheet },
  { id: 'registry', label: 'सभी रिकॉर्ड', icon: ClipboardList },
  { id: 'camps', label: 'कैम्प प्रबंधन', icon: Tent },
  { id: 'settings', label: 'जिला सेटिंग्स', icon: Settings },
];

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [settings, setSettings] = useState<DistrictSettings | null>(null);
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [camps, setCamps] = useState<Camp[]>([]);
  const [entries, setEntries] = useState<ParticipantEntry[]>([]);

  const [selectedCampId, setSelectedCampId] = useState<string | null>(null);
  const [registryStatusFilter, setRegistryStatusFilter] = useState<ReportStatus | 'all'>('all');

  const [campModalOpen, setCampModalOpen] = useState(false);
  const [editingCamp, setEditingCamp] = useState<Camp | null>(null);
  const [editingEntry, setEditingEntry] = useState<ParticipantEntry | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<
    | { kind: 'camp'; camp: Camp }
    | { kind: 'entry'; entry: ParticipantEntry }
    | { kind: 'admin'; uid: string }
    | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  const [printPayload, setPrintPayload] = useState<{ camp: Camp | null; entries: ParticipantEntry[] }>({
    camp: null,
    entries: [],
  });

  const districtName = settings?.districtName || DEFAULT_DISTRICT_NAME;
  const blocks = mergeDistrictBlocks(settings?.blocks || []);

  const loadWorkspaceData = useCallback(async (currentUser: User) => {
    setLoadingData(true);
    setDataError(null);
    try {
      const adminFlag = await checkUserIsAdmin(
        currentUser.uid,
        currentUser.email,
        currentUser.emailVerified
      );
      setIsAdmin(adminFlag);

      const [loadedSettings, loadedCamps, loadedEntries] = await Promise.all([
        fetchDistrictSettings(),
        fetchCamps(currentUser.uid, adminFlag),
        fetchEntries(currentUser.uid, adminFlag),
      ]);

      setSettings(loadedSettings);
      setCamps(loadedCamps);
      setEntries(loadedEntries);
      setSelectedCampId((prev) => {
        if (prev && loadedCamps.some((c) => c.id === prev)) return prev;
        return loadedCamps[0]?.id ?? null;
      });

      if (adminFlag) {
        const loadedAdmins = await fetchAdmins();
        setAdmins(loadedAdmins);
      } else {
        setAdmins([]);
      }
    } catch (err) {
      let msg = 'डेटा लोड करने में समस्या आई। कृपया पुनः प्रयास करें।';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message);
          if (parsed?.error) msg = parsed.error;
        } catch {
          msg = err.message;
        }
      }
      setDataError(msg);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void loadWorkspaceData(nextUser);
      } else {
        setIsAdmin(false);
        setSettings(null);
        setAdmins([]);
        setCamps([]);
        setEntries([]);
        setSelectedCampId(null);
      }
    });
    return unsub;
  }, [loadWorkspaceData]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'साइन इन विफल रहा।';
      if (msg.includes('popup-closed-by-user')) return;
      setAuthError('Google साइन इन पूरा नहीं हो सका। कृपया पुनः प्रयास करें।');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const triggerPrint = (camp: Camp | null, rows: ParticipantEntry[]) => {
    setPrintPayload({ camp, entries: rows });
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
      });
    });
  };

  const handleCreateOrUpdateCamp = async (values: {
    district: string;
    block: string;
    gramPanchayat: string;
    anganwadiVillage: string;
    gramSangathan: string;
    campLocation: string;
    campDate: string;
  }) => {
    if (!user) return;
    if (editingCamp) {
      await updateCampDetails(editingCamp.id, values);
      setCamps((prev) =>
        prev.map((c) => (c.id === editingCamp.id ? { ...c, ...values } : c))
      );
      setEditingCamp(null);
    } else {
      const created = await createCamp(user.uid, user.displayName || user.email || 'Operator', values);
      setCamps((prev) => [created, ...prev]);
      setSelectedCampId(created.id);
      setActiveTab('sheet-entry');
    }
  };

  const handleBatchSaveEntries = async (camp: Camp, rows: SheetDraftRow[]) => {
    const result = await batchAddEntries(camp, rows);
    setEntries((prev) =>
      [...result.added, ...prev].sort((a, b) => {
        const cmp = (b.campDate || '').localeCompare(a.campDate || '');
        if (cmp !== 0) return cmp;
        return (a.srNo || 0) - (b.srNo || 0);
      })
    );
    setCamps((prev) =>
      prev.map((c) =>
        c.id === camp.id
          ? {
              ...c,
              totalEntries: c.totalEntries + result.added.length,
              normalCount: c.normalCount + result.normalDelta,
              abnormalCount: c.abnormalCount + result.abnormalDelta,
              pendingCount: c.pendingCount + result.pendingDelta,
            }
          : c
      )
    );
  };

  const handleSaveEntryEdit = async (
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
  ) => {
    const updated = await updateParticipantEntry(entry, updates);
    setEntries((prev) => prev.map((e) => (e.id === entry.id ? updated : e)));
    if (entry.reportStatus !== updates.reportStatus) {
      setCamps((prev) =>
        prev.map((c) => {
          if (c.id !== entry.campId) return c;
          const next = { ...c };
          if (entry.reportStatus === 'normal') next.normalCount = Math.max(0, next.normalCount - 1);
          else if (entry.reportStatus === 'abnormal') next.abnormalCount = Math.max(0, next.abnormalCount - 1);
          else next.pendingCount = Math.max(0, next.pendingCount - 1);

          if (updates.reportStatus === 'normal') next.normalCount += 1;
          else if (updates.reportStatus === 'abnormal') next.abnormalCount += 1;
          else next.pendingCount += 1;
          return next;
        })
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmTarget || !user) return;
    setDeleting(true);
    try {
      if (confirmTarget.kind === 'camp') {
        const target = confirmTarget.camp;
        await deleteCampAndEntries(target.id, target.ownerId, isAdmin);
        setCamps((prev) => {
          const next = prev.filter((c) => c.id !== target.id);
          if (selectedCampId === target.id) {
            setSelectedCampId(next[0]?.id ?? null);
          }
          return next;
        });
        setEntries((prev) => prev.filter((e) => e.campId !== target.id));
      } else if (confirmTarget.kind === 'entry') {
        const target = confirmTarget.entry;
        await deleteParticipantEntry(target);
        setEntries((prev) => prev.filter((e) => e.id !== target.id));
        setCamps((prev) =>
          prev.map((c) => {
            if (c.id !== target.campId) return c;
            const next = { ...c, totalEntries: Math.max(0, c.totalEntries - 1) };
            if (target.reportStatus === 'normal') next.normalCount = Math.max(0, next.normalCount - 1);
            else if (target.reportStatus === 'abnormal') next.abnormalCount = Math.max(0, next.abnormalCount - 1);
            else next.pendingCount = Math.max(0, next.pendingCount - 1);
            return next;
          })
        );
      } else if (confirmTarget.kind === 'admin') {
        await removeAdminRecord(confirmTarget.uid);
        setAdmins((prev) => prev.filter((a) => a.uid !== confirmTarget.uid));
      }
      setConfirmTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveSettings = async (payload: { districtName: string; stateName: string; blocks: string[] }) => {
    if (!user) return;
    await saveDistrictSettings(user.uid, payload);
    setSettings({
      districtName: payload.districtName,
      stateName: payload.stateName,
      blocks: payload.blocks,
      updatedBy: user.uid,
      updatedAt: null,
    });
  };

  const handleAddAdmin = async (payload: { uid: string; email: string; name: string }) => {
    if (!user) return;
    await addAdminRecord(user.uid, payload);
    const refreshed = await fetchAdmins();
    setAdmins(refreshed);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 text-slate-600 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-teal-700" />
          पोर्टल लोड हो रहा है...
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginView onSignIn={handleSignIn} errorMessage={authError} />;
  }

  const currentNavLabel = NAV_ITEMS.find((i) => i.id === activeTab)?.label || 'डैशबोर्ड';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Hidden print-only प्रारूप - 3 table */}
      <PrintFormView
        districtName={districtName}
        camp={printPayload.camp}
        entries={printPayload.entries}
      />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-60 bg-white border-r border-slate-200 shrink-0 no-print sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-200">
          <div className="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center shrink-0">
            <Eye className="w-4 h-4" />
          </div>
          <span className="text-base font-semibold tracking-tight text-slate-900 whitespace-nowrap truncate">
            Netra AI Portal
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="text-xs">
            <p className="font-medium text-slate-900 truncate">{user.displayName || 'ऑपरेटर'}</p>
            <p className="text-slate-500 truncate mt-0.5">{user.email}</p>
            <p className="text-teal-700 font-medium mt-1">
              {isAdmin ? 'जिला एडमिन' : 'कैम्प ऑपरेटर'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 h-9 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            साइन आउट
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-white h-full flex flex-col border-r border-slate-200">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center">
                  <Eye className="w-4 h-4" />
                </div>
                <span className="text-base font-semibold text-slate-900">Netra AI Portal</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-lg text-sm font-medium ${
                      active ? 'bg-teal-50 text-teal-800' : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 space-y-3">
              <div className="text-xs">
                <p className="font-medium text-slate-900 truncate">{user.displayName || 'ऑपरेटर'}</p>
                <p className="text-slate-500 truncate">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full flex items-center justify-center gap-2 h-10 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
              >
                <LogOut className="w-4 h-4" />
                साइन आउट
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 no-print">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="मेनू खोलें"
              className="lg:hidden w-10 h-10 rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-100 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">प्रारूप - 3</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate">{currentNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadWorkspaceData(user)}
              disabled={loadingData}
              title="डेटा रिफ्रेश करें"
              className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-50 cursor-pointer shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingCamp(null);
                setCampModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              नया कैम्प
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {dataError && (
            <div className="mb-5 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 flex items-center justify-between gap-4">
              <span>{dataError}</span>
              <button
                type="button"
                onClick={() => void loadWorkspaceData(user)}
                className="text-xs font-semibold underline shrink-0 cursor-pointer"
              >
                पुनः प्रयास
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              districtName={districtName}
              isAdmin={isAdmin}
              camps={camps}
              entries={entries}
              loading={loadingData}
              onNewCamp={() => {
                setEditingCamp(null);
                setCampModalOpen(true);
              }}
              onOpenCampSheet={(campId) => {
                setSelectedCampId(campId);
                setActiveTab('sheet-entry');
              }}
              onFilterRegistry={(status) => {
                setRegistryStatusFilter(status);
                setActiveTab('registry');
              }}
              onExportExcel={() => exportEntriesToExcel(entries, camps, districtName)}
              onPrintDistrict={() => triggerPrint(null, entries)}
            />
          )}

          {activeTab === 'sheet-entry' && (
            <SheetEntryView
              camps={camps}
              entries={entries}
              selectedCampId={selectedCampId}
              onSelectCamp={setSelectedCampId}
              onNewCamp={() => {
                setEditingCamp(null);
                setCampModalOpen(true);
              }}
              onBatchSave={handleBatchSaveEntries}
              onEditEntry={(row) => setEditingEntry(row)}
              onDeleteEntry={(row) => setConfirmTarget({ kind: 'entry', entry: row })}
              onExportCampExcel={(camp, campEntries) =>
                exportEntriesToExcel(campEntries, [camp], camp.district, `Netra_AI_${camp.gramPanchayat.replace(/\s+/g, '_')}`)
              }
              onPrintCamp={(camp, campEntries) => triggerPrint(camp, campEntries)}
            />
          )}

          {activeTab === 'registry' && (
            <RegistryView
              entries={entries}
              statusFilter={registryStatusFilter}
              onStatusFilterChange={setRegistryStatusFilter}
              onEditEntry={(row) => setEditingEntry(row)}
              onDeleteEntry={(row) => setConfirmTarget({ kind: 'entry', entry: row })}
              onExportExcel={(filtered) => exportEntriesToExcel(filtered, camps, districtName)}
              onExportCSV={(filtered) => exportEntriesToCSV(filtered)}
              onPrintFiltered={(filtered) => triggerPrint(null, filtered)}
            />
          )}

          {activeTab === 'camps' && (
            <CampsView
              camps={camps}
              entries={entries}
              onNewCamp={() => {
                setEditingCamp(null);
                setCampModalOpen(true);
              }}
              onEditCamp={(camp) => {
                setEditingCamp(camp);
                setCampModalOpen(true);
              }}
              onDeleteCamp={(camp) => setConfirmTarget({ kind: 'camp', camp })}
              onOpenCampSheet={(campId) => {
                setSelectedCampId(campId);
                setActiveTab('sheet-entry');
              }}
              onExportCampExcel={(camp, campEntries) =>
                exportEntriesToExcel(campEntries, [camp], camp.district, `Netra_AI_${camp.gramPanchayat.replace(/\s+/g, '_')}`)
              }
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              currentUserUid={user.uid}
              currentUserEmail={user.email || ''}
              isAdmin={isAdmin}
              settings={settings}
              admins={admins}
              onSaveSettings={handleSaveSettings}
              onAddAdmin={handleAddAdmin}
              onRemoveAdmin={(uid) => {
                setConfirmTarget({ kind: 'admin', uid });
                return Promise.resolve();
              }}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <CampModal
        open={campModalOpen}
        onClose={() => {
          setCampModalOpen(false);
          setEditingCamp(null);
        }}
        defaultDistrict={districtName}
        blocks={blocks}
        editingCamp={editingCamp}
        onSubmit={handleCreateOrUpdateCamp}
      />

      <EditEntryModal
        entry={editingEntry}
        onClose={() => setEditingEntry(null)}
        onSave={handleSaveEntryEdit}
      />

      <ConfirmDialog
        open={confirmTarget !== null}
        title={
          confirmTarget?.kind === 'camp'
            ? 'कैम्प और उसका सभी डेटा हटाएँ?'
            : confirmTarget?.kind === 'admin'
            ? 'जिला एडमिन अधिकार हटाएँ?'
            : 'प्रतिभागी रिकॉर्ड हटाएँ?'
        }
        description={
          confirmTarget?.kind === 'camp'
            ? `"${confirmTarget.camp.gramPanchayat} (${confirmTarget.camp.anganwadiVillage})" कैम्प और इसके अंतर्गत दर्ज सभी प्रतिभागी रिकॉर्ड स्थायी रूप से हट जाएंगे।`
            : confirmTarget?.kind === 'admin'
            ? 'क्या आप इस उपयोगकर्ता से जिला एडमिन एक्सेस हटाना चाहते हैं?'
            : confirmTarget?.kind === 'entry'
            ? `"${confirmTarget.entry.participantName}" का रिकॉर्ड स्थायी रूप से हट जाएगा।`
            : ''
        }
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}
