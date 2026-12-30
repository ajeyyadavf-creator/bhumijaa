import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type QueryConstraint,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './config';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  CONSTRAINTS,
  type AdminRecord,
  type Camp,
  type DistrictSettings,
  type ParticipantEntry,
  type ReportStatus,
  type SheetDraftRow,
} from '../types';

function makeSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '')
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`.slice(0, CONSTRAINTS.maxIdLen);
}

function trimMax(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function normalizeMobile(value: string): string {
  return value.replace(/\D/g, '').slice(0, 10);
}

export function isValidMobile(value: string): boolean {
  return CONSTRAINTS.mobilePattern.test(value);
}

export async function checkUserIsAdmin(uid: string, email: string | null | undefined, emailVerified: boolean): Promise<boolean> {
  if (!uid || !emailVerified) return false;
  if (email && email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch (error) {
    // Non-admin checking own doc should be allowed by rules; if network/perm fails, treat as non-admin
    console.warn('Admin check warning:', error);
    return false;
  }
}

export async function fetchDistrictSettings(): Promise<DistrictSettings | null> {
  const path = 'settings/district';
  try {
    const snap = await getDoc(doc(db, 'settings', 'district'));
    if (!snap.exists()) return null;
    const data = snap.data() as DistrictSettings;
    return {
      districtName: data.districtName || '',
      stateName: data.stateName || '',
      blocks: Array.isArray(data.blocks) ? data.blocks : [],
      updatedBy: data.updatedBy || '',
      updatedAt: data.updatedAt ?? null,
    };
  } catch (error) {
    console.warn('Settings load warning:', error);
    return null;
  }
}

export async function saveDistrictSettings(
  actorUid: string,
  payload: { districtName: string; stateName: string; blocks: string[] }
): Promise<void> {
  const path = 'settings/district';
  const cleanBlocks = Array.from(
    new Set(
      payload.blocks
        .map((b) => trimMax(b, CONSTRAINTS.maxBlockLen))
        .filter((b) => b.length > 0)
    )
  ).slice(0, CONSTRAINTS.maxBlocksCount);

  const data = {
    districtName: trimMax(payload.districtName, CONSTRAINTS.maxDistrictLen) || 'जनपद (District)',
    stateName: trimMax(payload.stateName, CONSTRAINTS.maxStateLen),
    blocks: cleanBlocks,
    updatedBy: actorUid,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'settings', 'district'), data);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAdmins(): Promise<AdminRecord[]> {
  const path = 'admins';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => d.data() as AdminRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminRecord(
  actorUid: string,
  record: { uid: string; email: string; name: string }
): Promise<void> {
  const uid = record.uid.trim();
  if (!CONSTRAINTS.idPattern.test(uid) || uid.length > CONSTRAINTS.maxIdLen) {
    throw new Error('कृपया मान्य Firebase User UID दर्ज करें (केवल अक्षर, अंक, _ या -)।');
  }
  const email = trimMax(record.email, CONSTRAINTS.maxEmailLen).toLowerCase();
  if (!CONSTRAINTS.emailPattern.test(email)) {
    throw new Error('कृपया मान्य ईमेल पता दर्ज करें।');
  }
  const name = trimMax(record.name, CONSTRAINTS.maxOwnerNameLen);
  if (!name) {
    throw new Error('कृपया अधिकारी का नाम दर्ज करें।');
  }
  const path = `admins/${uid}`;
  try {
    await setDoc(doc(db, 'admins', uid), {
      uid,
      email,
      name,
      addedBy: actorUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminRecord(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchCamps(uid: string, isAdmin: boolean, maxDocs = 500): Promise<Camp[]> {
  const path = 'camps';
  try {
    const constraints: QueryConstraint[] = [];
    if (!isAdmin) {
      constraints.push(where('ownerId', '==', uid));
    }
    constraints.push(orderBy('campDate', 'desc'));
    constraints.push(limit(maxDocs));
    const snap = await getDocs(query(collection(db, path), ...constraints));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Camp, 'id'>) }));
  } catch (error) {
    // Fallback without orderBy in case composite index isn't built yet
    try {
      const fallbackConstraints: QueryConstraint[] = [];
      if (!isAdmin) {
        fallbackConstraints.push(where('ownerId', '==', uid));
      }
      fallbackConstraints.push(limit(maxDocs));
      const snap = await getDocs(query(collection(db, path), ...fallbackConstraints));
      const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Camp, 'id'>) }));
      return rows.sort((a, b) => (b.campDate || '').localeCompare(a.campDate || ''));
    } catch (innerErr) {
      handleFirestoreError(innerErr, OperationType.LIST, path);
    }
  }
}

export async function createCamp(
  ownerUid: string,
  ownerName: string,
  input: {
    district: string;
    block: string;
    gramPanchayat: string;
    anganwadiVillage: string;
    gramSangathan: string;
    campLocation: string;
    campDate: string;
  }
): Promise<Camp> {
  const campId = makeSafeId('camp');
  const district = trimMax(input.district, CONSTRAINTS.maxDistrictLen);
  const block = trimMax(input.block, CONSTRAINTS.maxBlockLen);
  const gramPanchayat = trimMax(input.gramPanchayat, CONSTRAINTS.maxGramPanchayatLen);
  const anganwadiVillage = trimMax(input.anganwadiVillage, CONSTRAINTS.maxAnganwadiLen);
  const gramSangathan = trimMax(input.gramSangathan, CONSTRAINTS.maxGramSangathanLen);
  const campLocation = trimMax(input.campLocation, CONSTRAINTS.maxLocationLen);
  const campDate = input.campDate.trim();
  const safeOwnerName = trimMax(ownerName || 'Operator', CONSTRAINTS.maxOwnerNameLen) || 'Operator';

  if (!district || !block || !gramPanchayat || !anganwadiVillage || !campLocation) {
    throw new Error('कृपया जिला, ब्लॉक, ग्राम पंचायत, आंगनवाड़ी/ग्राम और कैम्प का स्थान भरें।');
  }
  if (!CONSTRAINTS.datePattern.test(campDate)) {
    throw new Error('कृपया मान्य कैम्प दिनांक चुनें (YYYY-MM-DD)।');
  }

  const path = `camps/${campId}`;
  try {
    await setDoc(doc(db, 'camps', campId), {
      district,
      block,
      gramPanchayat,
      anganwadiVillage,
      gramSangathan,
      campLocation,
      campDate,
      ownerId: ownerUid,
      ownerName: safeOwnerName,
      totalEntries: 0,
      normalCount: 0,
      abnormalCount: 0,
      pendingCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: campId,
      district,
      block,
      gramPanchayat,
      anganwadiVillage,
      gramSangathan,
      campLocation,
      campDate,
      ownerId: ownerUid,
      ownerName: safeOwnerName,
      totalEntries: 0,
      normalCount: 0,
      abnormalCount: 0,
      pendingCount: 0,
      createdAt: null,
      updatedAt: null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCampDetails(
  campId: string,
  input: {
    district: string;
    block: string;
    gramPanchayat: string;
    anganwadiVillage: string;
    gramSangathan: string;
    campLocation: string;
    campDate: string;
  }
): Promise<void> {
  const path = `camps/${campId}`;
  const district = trimMax(input.district, CONSTRAINTS.maxDistrictLen);
  const block = trimMax(input.block, CONSTRAINTS.maxBlockLen);
  const gramPanchayat = trimMax(input.gramPanchayat, CONSTRAINTS.maxGramPanchayatLen);
  const anganwadiVillage = trimMax(input.anganwadiVillage, CONSTRAINTS.maxAnganwadiLen);
  const gramSangathan = trimMax(input.gramSangathan, CONSTRAINTS.maxGramSangathanLen);
  const campLocation = trimMax(input.campLocation, CONSTRAINTS.maxLocationLen);
  const campDate = input.campDate.trim();

  if (!district || !block || !gramPanchayat || !anganwadiVillage || !campLocation) {
    throw new Error('कृपया सभी आवश्यक कैम्प विवरण भरें।');
  }
  if (!CONSTRAINTS.datePattern.test(campDate)) {
    throw new Error('कृपया मान्य कैम्प दिनांक चुनें।');
  }

  try {
    await updateDoc(doc(db, 'camps', campId), {
      district,
      block,
      gramPanchayat,
      anganwadiVillage,
      gramSangathan,
      campLocation,
      campDate,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCampAndEntries(campId: string, ownerId: string, isAdmin: boolean): Promise<void> {
  const path = `camps/${campId}`;
  try {
    const constraints: QueryConstraint[] = [where('campId', '==', campId)];
    if (!isAdmin) {
      constraints.push(where('ownerId', '==', ownerId));
    }
    constraints.push(limit(500));
    const entrySnap = await getDocs(query(collection(db, 'entries'), ...constraints));

    // Delete in batches of 400 (Firestore max 500 ops/batch)
    const docs = entrySnap.docs;
    for (let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(db);
      docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    await deleteDoc(doc(db, 'camps', campId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchEntries(
  uid: string,
  isAdmin: boolean,
  options?: { campId?: string; maxDocs?: number }
): Promise<ParticipantEntry[]> {
  const path = 'entries';
  const maxDocs = options?.maxDocs ?? 1500;
  try {
    const constraints: QueryConstraint[] = [];
    if (!isAdmin) {
      constraints.push(where('ownerId', '==', uid));
    }
    if (options?.campId) {
      constraints.push(where('campId', '==', options.campId));
    }
    constraints.push(limit(maxDocs));
    const snap = await getDocs(query(collection(db, path), ...constraints));
    const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ParticipantEntry, 'id'>) }));
    return rows.sort((a, b) => {
      const dateCmp = (b.campDate || '').localeCompare(a.campDate || '');
      if (dateCmp !== 0) return dateCmp;
      return (a.srNo || 0) - (b.srNo || 0);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function batchAddEntries(
  camp: Camp,
  rows: SheetDraftRow[]
): Promise<{ added: ParticipantEntry[]; normalDelta: number; abnormalDelta: number; pendingDelta: number }> {
  const validRows = rows.filter((r) => r.participantName.trim().length > 0);
  if (validRows.length === 0) {
    throw new Error('कम से कम एक प्रतिभागी का नाम भरें।');
  }

  // Validate mobile numbers before writing
  for (const row of validRows) {
    const cleanMob = normalizeMobile(row.mobile);
    if (!isValidMobile(cleanMob)) {
      throw new Error(`क्र.सं. ${row.srNo} (${row.participantName}): मोबाइल नंबर 10 अंकों का होना चाहिए या खाली रखें।`);
    }
  }

  const createdEntries: ParticipantEntry[] = [];
  let normalDelta = 0;
  let abnormalDelta = 0;
  let pendingDelta = 0;

  // Firestore batch max 500 ops; chunk cleanly by 200 rows + 1 camp counter update
  for (let i = 0; i < validRows.length; i += 200) {
    const chunk = validRows.slice(i, i + 200);
    const batch = writeBatch(db);
    let cNorm = 0;
    let cAbn = 0;
    let cPend = 0;

    for (const row of chunk) {
      const entryId = makeSafeId('ent');
      const mobile = normalizeMobile(row.mobile);
      const status: ReportStatus =
        row.reportStatus === 'normal' || row.reportStatus === 'abnormal' || row.reportStatus === 'pending'
          ? row.reportStatus
          : 'pending';

      if (status === 'normal') cNorm += 1;
      else if (status === 'abnormal') cAbn += 1;
      else cPend += 1;

      const srNo = Math.min(Math.max(1, Math.floor(row.srNo || 1)), CONSTRAINTS.maxSrNo);
      const gramPanchayat = trimMax(row.gramPanchayat || camp.gramPanchayat, CONSTRAINTS.maxGramPanchayatLen) || camp.gramPanchayat;
      const gramSangathan = trimMax(row.gramSangathan || camp.gramSangathan, CONSTRAINTS.maxGramSangathanLen);
      const campLocation = trimMax(row.campLocation || camp.campLocation, CONSTRAINTS.maxLocationLen) || camp.campLocation;
      const participantName = trimMax(row.participantName, CONSTRAINTS.maxParticipantLen);
      const remarks = trimMax(row.remarks || '', CONSTRAINTS.maxRemarksLen);

      batch.set(doc(db, 'entries', entryId), {
        campId: camp.id,
        ownerId: camp.ownerId,
        srNo,
        block: camp.block,
        anganwadiVillage: camp.anganwadiVillage,
        gramPanchayat,
        gramSangathan,
        campLocation,
        participantName,
        mobile,
        reportStatus: status,
        remarks,
        campDate: camp.campDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      createdEntries.push({
        id: entryId,
        campId: camp.id,
        ownerId: camp.ownerId,
        srNo,
        block: camp.block,
        anganwadiVillage: camp.anganwadiVillage,
        gramPanchayat,
        gramSangathan,
        campLocation,
        participantName,
        mobile,
        reportStatus: status,
        remarks,
        campDate: camp.campDate,
        createdAt: null,
        updatedAt: null,
      });
    }

    batch.update(doc(db, 'camps', camp.id), {
      totalEntries: increment(chunk.length),
      normalCount: increment(cNorm),
      abnormalCount: increment(cAbn),
      pendingCount: increment(cPend),
      updatedAt: serverTimestamp(),
    });

    normalDelta += cNorm;
    abnormalDelta += cAbn;
    pendingDelta += cPend;

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'entries');
    }
  }

  return { added: createdEntries, normalDelta, abnormalDelta, pendingDelta };
}

export async function updateParticipantEntry(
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
): Promise<ParticipantEntry> {
  const cleanMob = normalizeMobile(updates.mobile);
  if (!isValidMobile(cleanMob)) {
    throw new Error('मोबाइल नंबर 10 अंकों का होना चाहिए या खाली रखें।');
  }
  const participantName = trimMax(updates.participantName, CONSTRAINTS.maxParticipantLen);
  if (!participantName) {
    throw new Error('प्रतिभागी का नाम आवश्यक है।');
  }
  const gramPanchayat = trimMax(updates.gramPanchayat, CONSTRAINTS.maxGramPanchayatLen);
  const campLocation = trimMax(updates.campLocation, CONSTRAINTS.maxLocationLen);
  if (!gramPanchayat || !campLocation) {
    throw new Error('ग्राम पंचायत और कैम्प का स्थान आवश्यक है।');
  }

  const nextData = {
    srNo: Math.min(Math.max(1, Math.floor(updates.srNo || entry.srNo)), CONSTRAINTS.maxSrNo),
    gramPanchayat,
    gramSangathan: trimMax(updates.gramSangathan, CONSTRAINTS.maxGramSangathanLen),
    campLocation,
    participantName,
    mobile: cleanMob,
    reportStatus: updates.reportStatus,
    remarks: trimMax(updates.remarks, CONSTRAINTS.maxRemarksLen),
    updatedAt: serverTimestamp(),
  };

  const batch = writeBatch(db);
  batch.update(doc(db, 'entries', entry.id), nextData);

  if (entry.reportStatus !== updates.reportStatus) {
    const campDelta: Record<string, ReturnType<typeof increment> | ReturnType<typeof serverTimestamp>> = {
      updatedAt: serverTimestamp(),
    };
    if (entry.reportStatus === 'normal') campDelta.normalCount = increment(-1);
    else if (entry.reportStatus === 'abnormal') campDelta.abnormalCount = increment(-1);
    else campDelta.pendingCount = increment(-1);

    if (updates.reportStatus === 'normal') campDelta.normalCount = increment(1);
    else if (updates.reportStatus === 'abnormal') campDelta.abnormalCount = increment(1);
    else campDelta.pendingCount = increment(1);

    batch.update(doc(db, 'camps', entry.campId), campDelta);
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `entries/${entry.id}`);
  }

  return {
    ...entry,
    srNo: nextData.srNo,
    gramPanchayat: nextData.gramPanchayat,
    gramSangathan: nextData.gramSangathan,
    campLocation: nextData.campLocation,
    participantName: nextData.participantName,
    mobile: nextData.mobile,
    reportStatus: nextData.reportStatus,
    remarks: nextData.remarks,
  };
}

export async function deleteParticipantEntry(entry: ParticipantEntry): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'entries', entry.id));

  const campDelta: Record<string, ReturnType<typeof increment> | ReturnType<typeof serverTimestamp>> = {
    totalEntries: increment(-1),
    updatedAt: serverTimestamp(),
  };
  if (entry.reportStatus === 'normal') campDelta.normalCount = increment(-1);
  else if (entry.reportStatus === 'abnormal') campDelta.abnormalCount = increment(-1);
  else campDelta.pendingCount = increment(-1);

  batch.update(doc(db, 'camps', entry.campId), campDelta);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `entries/${entry.id}`);
  }
}

/**
 * Recompute camp counter aggregates from actual entries (self-healing if needed).
 */
export async function syncCampCountsFromEntries(campId: string, entries: ParticipantEntry[]): Promise<void> {
  const campEntries = entries.filter((e) => e.campId === campId);
  const normalCount = campEntries.filter((e) => e.reportStatus === 'normal').length;
  const abnormalCount = campEntries.filter((e) => e.reportStatus === 'abnormal').length;
  const pendingCount = campEntries.filter((e) => e.reportStatus === 'pending').length;

  try {
    await updateDoc(doc(db, 'camps', campId), {
      totalEntries: campEntries.length,
      normalCount,
      abnormalCount,
      pendingCount,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `camps/${campId}`);
  }
}
