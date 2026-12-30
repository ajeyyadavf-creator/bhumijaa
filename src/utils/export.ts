import * as XLSX from 'xlsx';
import { REPORT_STATUS_META, type Camp, type ParticipantEntry } from '../types';

export function formatDateHi(isoDate: string): string {
  if (!isoDate || isoDate.length < 10) return isoDate || '—';
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildRowsForExport(entries: ParticipantEntry[]) {
  return entries.map((e, idx) => ({
    'क्र.सं.': idx + 1,
    'कैम्प क्र.सं.': e.srNo,
    'ब्लॉक (Block)': e.block,
    'आंगनवाड़ी केंद्र / ग्राम': e.anganwadiVillage,
    'ग्राम पंचायत का नाम': e.gramPanchayat,
    'ग्राम संगठन का नाम': e.gramSangathan || '—',
    'कैम्प का स्थान': e.campLocation,
    'कैम्प दिनांक': formatDateHi(e.campDate),
    'प्रतिभागी का नाम': e.participantName,
    'मोबाइल नं.': e.mobile || '',
    'रिपोर्ट विवरण': REPORT_STATUS_META[e.reportStatus]?.shortLabel || e.reportStatus,
    'टिप्पणी / रेफरल नोट': e.remarks || '',
  }));
}

export function exportEntriesToExcel(
  entries: ParticipantEntry[],
  camps: Camp[],
  districtName: string,
  filePrefix = 'Netra_AI_Eye_Camp_Report'
): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Participant Master Register (Praroop - 3)
  const rows = buildRowsForExport(entries);
  const wsEntries = XLSX.utils.json_to_sheet(rows);
  wsEntries['!cols'] = [
    { wch: 8 },
    { wch: 11 },
    { wch: 16 },
    { wch: 22 },
    { wch: 22 },
    { wch: 22 },
    { wch: 24 },
    { wch: 13 },
    { wch: 24 },
    { wch: 14 },
    { wch: 20 },
    { wch: 26 },
  ];
  XLSX.utils.book_append_sheet(wb, wsEntries, 'प्रारूप-3 डेटा');

  // Sheet 2: Block-wise Summary
  const blockMap = new Map<string, { camps: Set<string>; total: number; normal: number; abnormal: number; pending: number }>();
  for (const e of entries) {
    const key = e.block || 'अन्य';
    if (!blockMap.has(key)) {
      blockMap.set(key, { camps: new Set(), total: 0, normal: 0, abnormal: 0, pending: 0 });
    }
    const item = blockMap.get(key)!;
    item.camps.add(e.campId);
    item.total += 1;
    if (e.reportStatus === 'normal') item.normal += 1;
    else if (e.reportStatus === 'abnormal') item.abnormal += 1;
    else item.pending += 1;
  }

  const summaryRows = Array.from(blockMap.entries()).map(([block, stats]) => ({
    'जिला': districtName || '—',
    'ब्लॉक': block,
    'कुल कैम्प': stats.camps.size,
    'कुल प्रतिभागी': stats.total,
    'सामान्य (Normal)': stats.normal,
    'असामान्य (Abnormal)': stats.abnormal,
    'लंबित (Pending)': stats.pending,
    'असामान्य %': stats.total > 0 ? `${((stats.abnormal / stats.total) * 100).toFixed(1)}%` : '0%',
  }));

  if (summaryRows.length > 0) {
    const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
    wsSummary['!cols'] = [
      { wch: 18 },
      { wch: 20 },
      { wch: 12 },
      { wch: 14 },
      { wch: 16 },
      { wch: 18 },
      { wch: 14 },
      { wch: 12 },
    ];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'ब्लॉक सारांश');
  }

  // Sheet 3: Camp Register
  const campRows = camps.map((c, idx) => {
    const ce = entries.filter((e) => e.campId === c.id);
    const total = ce.length > 0 ? ce.length : c.totalEntries;
    const normal = ce.length > 0 ? ce.filter((e) => e.reportStatus === 'normal').length : c.normalCount;
    const abnormal = ce.length > 0 ? ce.filter((e) => e.reportStatus === 'abnormal').length : c.abnormalCount;
    const pending = ce.length > 0 ? ce.filter((e) => e.reportStatus === 'pending').length : c.pendingCount;
    return {
      'क्र.सं.': idx + 1,
      'जिला': c.district,
      'ब्लॉक': c.block,
      'ग्राम पंचायत': c.gramPanchayat,
      'आंगनवाड़ी केंद्र / ग्राम': c.anganwadiVillage,
      'ग्राम संगठन': c.gramSangathan || '—',
      'कैम्प स्थान': c.campLocation,
      'दिनांक': formatDateHi(c.campDate),
      'ऑपरेटर': c.ownerName,
      'कुल जांच': total,
      'सामान्य': normal,
      'असामान्य': abnormal,
      'लंबित': pending,
    };
  });
  if (campRows.length > 0) {
    const wsCamps = XLSX.utils.json_to_sheet(campRows);
    XLSX.utils.book_append_sheet(wb, wsCamps, 'कैम्प सूची');
  }

  const safeDate = todayIso();
  XLSX.writeFile(wb, `${filePrefix}_${safeDate}.xlsx`);
}

export function exportEntriesToCSV(entries: ParticipantEntry[], filePrefix = 'Netra_AI_Eye_Camp'): void {
  const rows = buildRowsForExport(entries);
  if (rows.length === 0) return;

  const headers = Object.keys(rows[0]) as Array<keyof (typeof rows)[0]>;
  const escapeCsv = (val: unknown) => {
    const str = String(val ?? '');
    if (str.includes('"') || str.includes(',') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escapeCsv).join(','),
    ...rows.map((r) => headers.map((h) => escapeCsv(r[h])).join(',')),
  ];

  // UTF-8 BOM ensures Excel opens Hindi Devanagari characters accurately
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filePrefix}_${todayIso()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
