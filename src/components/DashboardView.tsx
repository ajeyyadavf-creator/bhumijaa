import { useMemo } from 'react';
import { ArrowRight, Download, FileSpreadsheet, Plus, Printer } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Camp, ParticipantEntry, ReportStatus } from '../types';
import { formatDateHi } from '../utils/export';

interface DashboardViewProps {
  districtName: string;
  isAdmin: boolean;
  camps: Camp[];
  entries: ParticipantEntry[];
  loading: boolean;
  onNewCamp: () => void;
  onOpenCampSheet: (campId: string) => void;
  onFilterRegistry: (status: ReportStatus | 'all') => void;
  onExportExcel: () => void;
  onPrintDistrict: () => void;
}

export function DashboardView({
  districtName,
  isAdmin,
  camps,
  entries,
  loading,
  onNewCamp,
  onOpenCampSheet,
  onFilterRegistry,
  onExportExcel,
  onPrintDistrict,
}: DashboardViewProps) {
  const stats = useMemo(() => {
    const total = entries.length;
    const normal = entries.filter((e) => e.reportStatus === 'normal').length;
    const abnormal = entries.filter((e) => e.reportStatus === 'abnormal').length;
    const pending = entries.filter((e) => e.reportStatus === 'pending').length;
    const gpSet = new Set(entries.map((e) => `${e.block}|${e.gramPanchayat}`));
    const blockSet = new Set(camps.map((c) => c.block));
    return {
      campsCount: camps.length,
      blocksCount: blockSet.size,
      gpsCount: gpSet.size,
      total,
      normal,
      abnormal,
      pending,
      normalPct: total > 0 ? Math.round((normal / total) * 100) : 0,
      abnormalPct: total > 0 ? Math.round((abnormal / total) * 100) : 0,
      pendingPct: total > 0 ? Math.round((pending / total) * 100) : 0,
    };
  }, [camps, entries]);

  const blockChartData = useMemo(() => {
    const map = new Map<string, { block: string; normal: number; abnormal: number; pending: number; total: number }>();
    for (const c of camps) {
      const b = c.block || 'अन्य';
      if (!map.has(b)) map.set(b, { block: b, normal: 0, abnormal: 0, pending: 0, total: 0 });
    }
    for (const e of entries) {
      const b = e.block || 'अन्य';
      if (!map.has(b)) map.set(b, { block: b, normal: 0, abnormal: 0, pending: 0, total: 0 });
      const row = map.get(b)!;
      row.total += 1;
      if (e.reportStatus === 'normal') row.normal += 1;
      else if (e.reportStatus === 'abnormal') row.abnormal += 1;
      else row.pending += 1;
    }
    return Array.from(map.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 12);
  }, [camps, entries]);

  const recentCamps = useMemo(() => camps.slice(0, 8), [camps]);

  const campLiveCount = (camp: Camp) => {
    const rows = entries.filter((e) => e.campId === camp.id);
    if (rows.length === 0) {
      return {
        total: camp.totalEntries,
        normal: camp.normalCount,
        abnormal: camp.abnormalCount,
        pending: camp.pendingCount,
      };
    }
    return {
      total: rows.length,
      normal: rows.filter((r) => r.reportStatus === 'normal').length,
      abnormal: rows.filter((r) => r.reportStatus === 'abnormal').length,
      pending: rows.filter((r) => r.reportStatus === 'pending').length,
    };
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 bg-white border border-slate-200 rounded-xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((k) => (
            <div key={k} className="h-24 bg-white border border-slate-200 rounded-xl" />
          ))}
        </div>
        <div className="h-72 bg-white border border-slate-200 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header summary strip */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1">
            {districtName || 'जनपद डैशबोर्ड'} · {isAdmin ? 'जिला एडमिन दृश्य (समस्त ब्लॉक)' : 'ऑपरेटर दृश्य (आपके कैम्प)'}
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            प्रारूप - 3 (Netra AI) आई कैम्प सारांश
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onPrintDistrict}
            disabled={entries.length === 0}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-sm font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            प्रिंट रिपोर्ट
          </button>
          <button
            type="button"
            onClick={onExportExcel}
            disabled={entries.length === 0}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-sm font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Excel डाउनलोड
          </button>
          <button
            type="button"
            onClick={onNewCamp}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            नया कैम्प जोड़ें
          </button>
        </div>
      </div>

      {/* KPI Row — Single elevation, clean hairline dividers, tabular numbers */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onFilterRegistry('all')}
          className="text-left bg-white border border-slate-200 hover:border-teal-600/50 rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 mb-2">कुल प्रतिभागी (Total Screened)</p>
          <p className="text-3xl font-semibold text-slate-900 tabular-nums">{stats.total}</p>
          <p className="text-xs text-slate-500 mt-2 tabular-nums">
            {stats.campsCount} कैम्प · {stats.blocksCount} ब्लॉक · {stats.gpsCount} पंचायत
          </p>
        </button>

        <button
          type="button"
          onClick={() => onFilterRegistry('normal')}
          className="text-left bg-white border border-slate-200 hover:border-emerald-600/50 rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-emerald-700 mb-2">सामान्य रिपोर्ट (Normal)</p>
          <p className="text-3xl font-semibold text-slate-900 tabular-nums">{stats.normal}</p>
          <p className="text-xs text-slate-500 mt-2 tabular-nums">कुल जांच का {stats.normalPct}%</p>
        </button>

        <button
          type="button"
          onClick={() => onFilterRegistry('abnormal')}
          className="text-left bg-white border border-slate-200 hover:border-red-600/50 rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-red-700 mb-2">असामान्य / रेफरल (Abnormal)</p>
          <p className="text-3xl font-semibold text-red-700 tabular-nums">{stats.abnormal}</p>
          <p className="text-xs text-slate-500 mt-2 tabular-nums">कुल जांच का {stats.abnormalPct}% · फॉलो-अप</p>
        </button>

        <button
          type="button"
          onClick={() => onFilterRegistry('pending')}
          className="text-left bg-white border border-slate-200 hover:border-amber-600/50 rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-amber-700 mb-2">लंबित रिपोर्ट (Pending)</p>
          <p className="text-3xl font-semibold text-slate-900 tabular-nums">{stats.pending}</p>
          <p className="text-xs text-slate-500 mt-2 tabular-nums">कुल जांच का {stats.pendingPct}%</p>
        </button>
      </div>

      {/* Empty state if no camps exist yet */}
      {camps.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <div className="mx-auto w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mb-4">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900 mb-2">अभी कोई कैम्प डेटा दर्ज नहीं हुआ है</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto mb-6 leading-relaxed">
            पहला आंगनवाड़ी आई कैम्प बनाएँ और 10, 25 या 50 प्रतिभागियों का प्रारूप - 3 डेटा एक साथ शीट में सेव करें।
          </p>
          <button
            type="button"
            onClick={onNewCamp}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-sm font-medium text-white transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            पहला आई कैम्प जोड़ें
          </button>
        </div>
      ) : (
        <>
          {/* Block-wise breakdown chart + distribution bar */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">ब्लॉक-वार जांच विवरण</h2>
                  <p className="text-xs text-slate-500 mt-0.5">सामान्य, असामान्य और लंबित मामलों की तुलना</p>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-600">
                  <span className="text-emerald-700 font-medium">सामान्य</span>
                  <span className="text-red-700 font-medium">असामान्य</span>
                  <span className="text-amber-700 font-medium">लंबित</span>
                </div>
              </div>
              <div className="flex-1 min-h-[260px]">
                {blockChartData.length > 0 && entries.length > 0 ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={blockChartData} margin={{ top: 8, right: 8, left: -16, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="block" tick={{ fill: '#475569', fontSize: 12 }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderColor: '#cbd5e1',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="normal" name="सामान्य" stackId="a" fill="#15803d" radius={[0, 0, 0, 0]} maxBarSize={42} />
                      <Bar dataKey="abnormal" name="असामान्य" stackId="a" fill="#b91c1c" radius={[0, 0, 0, 0]} maxBarSize={42} />
                      <Bar dataKey="pending" name="लंबित" stackId="a" fill="#d97706" radius={[4, 4, 0, 0]} maxBarSize={42} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[260px] flex items-center justify-center text-sm text-slate-500">
                    ग्राफ़ देखने के लिए कैम्प में कम से कम एक प्रतिभागी जोड़ें
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900 mb-1">रिपोर्ट अनुपात</h2>
                <p className="text-xs text-slate-500 mb-5">समस्त दर्ज प्रतिभागियों की स्थिति</p>

                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="text-slate-700 font-medium">सामान्य (Normal)</span>
                      <span className="tabular-nums font-medium text-emerald-700">
                        {stats.normal} ({stats.normalPct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-700 transition-all" style={{ width: `${stats.normalPct}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="text-slate-700 font-medium">असामान्य (Abnormal)</span>
                      <span className="tabular-nums font-medium text-red-700">
                        {stats.abnormal} ({stats.abnormalPct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-red-700 transition-all" style={{ width: `${stats.abnormalPct}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="text-slate-700 font-medium">लंबित (Pending)</span>
                      <span className="tabular-nums font-medium text-amber-700">
                        {stats.pending} ({stats.pendingPct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-600 transition-all" style={{ width: `${stats.pendingPct}%` }} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onFilterRegistry('abnormal')}
                  className="w-full inline-flex items-center justify-between px-4 py-2.5 rounded-lg bg-red-50 hover:bg-red-100 text-sm font-medium text-red-800 transition-colors cursor-pointer"
                >
                  <span>असामान्य / रेफरल सूची देखें</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Recent Camps Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">हाल के आंगनवाड़ी कैम्प</h2>
                <p className="text-xs text-slate-500 mt-0.5">सीधे डेटा फीड करने के लिए किसी भी कैम्प पर क्लिक करें</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                    <th className="text-left py-2.5 px-4">दिनांक</th>
                    <th className="text-left py-2.5 px-4">ब्लॉक</th>
                    <th className="text-left py-2.5 px-4">ग्राम पंचायत / आंगनवाड़ी</th>
                    <th className="text-left py-2.5 px-4">कैम्प स्थान</th>
                    <th className="text-right py-2.5 px-4">कुल</th>
                    <th className="text-right py-2.5 px-4">सामान्य</th>
                    <th className="text-right py-2.5 px-4">असामान्य</th>
                    <th className="text-right py-2.5 px-4">लंबित</th>
                    <th className="text-right py-2.5 px-4">कार्य</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentCamps.map((c) => {
                    const cnt = campLiveCount(c);
                    return (
                      <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 tabular-nums text-slate-600 whitespace-nowrap">{formatDateHi(c.campDate)}</td>
                        <td className="py-3 px-4 font-medium text-slate-800 whitespace-nowrap">{c.block}</td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900">{c.gramPanchayat}</div>
                          <div className="text-xs text-slate-500">{c.anganwadiVillage}</div>
                        </td>
                        <td className="py-3 px-4 text-slate-600 max-w-[200px] truncate">{c.campLocation}</td>
                        <td className="py-3 px-4 text-right tabular-nums font-medium text-slate-900">{cnt.total}</td>
                        <td className="py-3 px-4 text-right tabular-nums text-emerald-700 font-medium">{cnt.normal}</td>
                        <td className="py-3 px-4 text-right tabular-nums text-red-700 font-medium">{cnt.abnormal}</td>
                        <td className="py-3 px-4 text-right tabular-nums text-amber-700 font-medium">{cnt.pending}</td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onOpenCampSheet(c.id)}
                            className="text-xs font-medium text-teal-700 hover:text-teal-900 underline-offset-2 hover:underline cursor-pointer"
                          >
                            शीट खोलें
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
