import type { Timestamp } from 'firebase/firestore';

export type ReportStatus = 'normal' | 'abnormal' | 'pending';

export type NavTab = 'dashboard' | 'sheet-entry' | 'registry' | 'camps' | 'settings';

export const BOOTSTRAP_ADMIN_EMAIL = 'ajey.yadavf@gmail.com';

export const BLANK_PDF_PATH = '/assets/aistudio/Netra_AI_Eye_Camp_Blank_Form_66484e22.pdf';

export const CONSTRAINTS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  datePattern: /^\d{4}-\d{2}-\d{2}$/,
  mobilePattern: /^$|^[0-9]{10}$/,
  emailPattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  maxIdLen: 128,
  maxDistrictLen: 100,
  maxStateLen: 100,
  maxBlockLen: 100,
  maxBlocksCount: 40,
  maxGramPanchayatLen: 120,
  maxAnganwadiLen: 120,
  maxGramSangathanLen: 120,
  maxLocationLen: 160,
  maxParticipantLen: 120,
  maxOwnerNameLen: 100,
  maxEmailLen: 120,
  maxRemarksLen: 300,
  maxSrNo: 9999,
  maxCounter: 5000,
} as const;

export const REPORT_STATUS_META: Record<
  ReportStatus,
  { labelHi: string; labelEn: string; shortLabel: string; textClass: string; bgClass: string; ringClass: string; hex: string }
> = {
  normal: {
    labelHi: 'सामान्य',
    labelEn: 'Normal',
    shortLabel: 'सामान्य (Normal)',
    textClass: 'text-emerald-700',
    bgClass: 'bg-emerald-50',
    ringClass: 'ring-emerald-200',
    hex: '#15803d',
  },
  abnormal: {
    labelHi: 'असामान्य',
    labelEn: 'Abnormal',
    shortLabel: 'असामान्य (Abnormal)',
    textClass: 'text-red-700',
    bgClass: 'bg-red-50',
    ringClass: 'ring-red-200',
    hex: '#b91c1c',
  },
  pending: {
    labelHi: 'लंबित',
    labelEn: 'Pending',
    shortLabel: 'लंबित (Pending)',
    textClass: 'text-amber-700',
    bgClass: 'bg-amber-50',
    ringClass: 'ring-amber-200',
    hex: '#b45309',
  },
};

export interface DistrictSettings {
  districtName: string;
  stateName: string;
  blocks: string[];
  updatedBy: string;
  updatedAt?: Timestamp | null;
}

export interface AdminRecord {
  uid: string;
  email: string;
  name: string;
  addedBy: string;
  createdAt?: Timestamp | null;
}

export interface Camp {
  id: string;
  district: string;
  block: string;
  gramPanchayat: string;
  anganwadiVillage: string;
  gramSangathan: string;
  campLocation: string;
  campDate: string; // YYYY-MM-DD
  ownerId: string;
  ownerName: string;
  totalEntries: number;
  normalCount: number;
  abnormalCount: number;
  pendingCount: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ParticipantEntry {
  id: string;
  campId: string;
  ownerId: string;
  srNo: number;
  block: string;
  anganwadiVillage: string;
  gramPanchayat: string;
  gramSangathan: string;
  campLocation: string;
  participantName: string;
  mobile: string;
  reportStatus: ReportStatus;
  remarks: string;
  campDate: string; // YYYY-MM-DD
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SheetDraftRow {
  rowKey: string;
  srNo: number;
  gramPanchayat: string;
  gramSangathan: string;
  campLocation: string;
  participantName: string;
  mobile: string;
  reportStatus: ReportStatus;
  remarks: string;
}
