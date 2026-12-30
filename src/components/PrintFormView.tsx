import { REPORT_STATUS_META, type Camp, type ParticipantEntry } from '../types';
import { formatDateHi } from '../utils/export';

interface PrintFormViewProps {
  districtName: string;
  camp?: Camp | null;
  entries: ParticipantEntry[];
}

export function PrintFormView({ districtName, camp, entries }: PrintFormViewProps) {
  return (
    <div className="print-only">
      <div style={{ textAlign: 'center', marginBottom: '12px' }}>
        <h1 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>
          प्रारूप - 3 (Netra AI) आई कैम्प
        </h1>
        <p style={{ fontSize: '13px', margin: '4px 0 0 0', fontWeight: 600 }}>
          {camp
            ? `आंगनवाड़ी केंद्र (ग्राम: ${camp.anganwadiVillage}) · ब्लॉक: ${camp.block} · जिला: ${camp.district} · दिनांक: ${formatDateHi(camp.campDate)}`
            : `जिला: ${districtName || 'समस्त जनपद'} · कुल प्रतिभागी: ${entries.length}`}
        </p>
      </div>

      <table className="print-form-table">
        <thead>
          <tr>
            <th style={{ width: '5%', textAlign: 'center' }}>क्र.सं.</th>
            <th style={{ width: '15%' }}>ग्राम पंचायत का नाम</th>
            <th style={{ width: '16%' }}>ग्राम संगठन का नाम</th>
            <th style={{ width: '16%' }}>कैम्प का स्थान</th>
            <th style={{ width: '18%' }}>प्रतिभागी का नाम</th>
            <th style={{ width: '12%' }}>मोबाइल नं.</th>
            <th style={{ width: '18%' }}>रिपोर्ट विवरण (सामान्य / असामान्य)</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((row, idx) => (
            <tr key={row.id}>
              <td style={{ textAlign: 'center' }} className="tabular-nums">
                {camp ? row.srNo : idx + 1}
              </td>
              <td>{row.gramPanchayat}</td>
              <td>{row.gramSangathan || '—'}</td>
              <td>{row.campLocation}</td>
              <td>{row.participantName}</td>
              <td className="tabular-nums">{row.mobile || '—'}</td>
              <td>
                {REPORT_STATUS_META[row.reportStatus]?.labelHi || row.reportStatus}
                {row.remarks ? ` (${row.remarks})` : ''}
              </td>
            </tr>
          ))}
          {entries.length === 0 && (
            <tr>
              <td colSpan={7} style={{ textAlign: 'center', padding: '16px' }}>
                कोई रिकॉर्ड उपलब्ध नहीं है
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
