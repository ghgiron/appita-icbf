import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy 
} from 'firebase/firestore';
import { db } from './config';
import { ItaEvidence, UserProfile } from '../types';

/**
 * Helper to get the reference of the strict subcollection:
 * artifacts/{appId}/public/data/ita_evidences
 */
function getEvidencesCollectionRef(appId: string) {
  return collection(db, 'artifacts', appId, 'public', 'data', 'ita_evidences');
}

/**
 * Helper to get the reference of a specific evidence document.
 */
function getEvidenceDocRef(appId: string, evidenceId: string) {
  return doc(db, 'artifacts', appId, 'public', 'data', 'ita_evidences', evidenceId);
}

/**
 * Fetches evidences based on the user's role.
 * - 'drc_auditor' receives all evidences in the application.
 * - 'area_misional' receives only their own created evidences.
 * 
 * @param appId - The application ID.
 * @param userProfile - The current user's profile.
 * @returns A list of evidences matching the query.
 */
export async function getEvidences(appId: string, userProfile: UserProfile): Promise<ItaEvidence[]> {
  const colRef = getEvidencesCollectionRef(appId);
  let q;

  if (userProfile.role === 'drc_auditor') {
    // Auditors can view all, ordered by creation date
    q = query(colRef, orderBy('timestamp', 'desc'));
  } else {
    // Mission area users can only view their own evidences
    q = query(
      colRef, 
      where('userId', '==', userProfile.uid),
      orderBy('timestamp', 'desc')
    );
  }

  const querySnapshot = await getDocs(q);
  const evidences: ItaEvidence[] = [];
  
  querySnapshot.forEach((docSnap) => {
    evidences.push(docSnap.data() as ItaEvidence);
  });

  return evidences;
}

/**
 * Submits a new evidence document.
 * 
 * @param appId - The application ID.
 * @param numeral - The matrix item number (e.g. '1.1').
 * @param url - The URL to the evidence file on SharePoint/Portal.
 * @param description - Additional user annotations or notes.
 * @param userProfile - The profile of the submitter.
 * @returns The created ItaEvidence object.
 */
export async function createEvidence(
  appId: string,
  numeral: string,
  url: string,
  description: string,
  userProfile: UserProfile
): Promise<ItaEvidence> {
  if (userProfile.role !== 'area_misional') {
    throw new Error('Only area_misional users can submit new evidences.');
  }

  const colRef = getEvidencesCollectionRef(appId);
  const newDocRef = doc(colRef); // Generate auto ID

  const newEvidence: ItaEvidence = {
    id: newDocRef.id,
    numeral: numeral.trim(),
    url: url.trim(),
    description: description.trim(),
    userId: userProfile.uid,
    userName: userProfile.name,
    timestamp: new Date().toISOString(),
    status: 'Pendiente Revisión',
    rejectReason: null,
    auditDate: null,
    auditorRole: null
  };

  // Write new evidence document to Firestore
  await setDoc(newDocRef, newEvidence);
  return newEvidence;
}

/**
 * Updates an existing evidence. Allowed only for the creator, and only if it is in 'Pendiente Revisión'.
 * 
 * @param appId - The application ID.
 * @param evidenceId - The ID of the evidence to update.
 * @param updates - Object containing the fields to update.
 * @param userProfile - The profile of the user making the edit.
 */
export async function updateEvidence(
  appId: string,
  evidenceId: string,
  updates: { numeral: string; url: string; description: string },
  userProfile: UserProfile
): Promise<void> {
  const docRef = getEvidenceDocRef(appId, evidenceId);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) {
    throw new Error('Evidence does not exist.');
  }

  const currentData = docSnap.data() as ItaEvidence;

  if (currentData.userId !== userProfile.uid) {
    throw new Error('You do not have permission to modify this evidence.');
  }

  if (currentData.status !== 'Pendiente Revisión') {
    throw new Error('Only evidences in "Pendiente Revisión" status can be edited.');
  }

  await updateDoc(docRef, {
    numeral: updates.numeral.trim(),
    url: updates.url.trim(),
    description: updates.description.trim(),
    userName: userProfile.name // Keeps name in sync
  });
}

/**
 * Performs an audit evaluation on a submitted evidence. Only allowed for drc_auditor.
 * 
 * @param appId - The application ID.
 * @param evidenceId - The ID of the evidence being reviewed.
 * @param decision - The decision status ('Aprobado' | 'Rechazado').
 * @param rejectReason - The reason for rejection (required if status is 'Rechazado', otherwise null).
 * @param auditorProfile - The auditor's profile.
 */
export async function auditEvidence(
  appId: string,
  evidenceId: string,
  decision: 'Aprobado' | 'Rechazado',
  rejectReason: string | null,
  auditorProfile: UserProfile
): Promise<void> {
  if (auditorProfile.role !== 'drc_auditor') {
    throw new Error('Only DRC Auditors can audit and evaluate evidence.');
  }

  if (decision === 'Rechazado' && (!rejectReason || rejectReason.trim() === '')) {
    throw new Error('A rejection reason must be specified when rejecting evidence.');
  }

  const docRef = getEvidenceDocRef(appId, evidenceId);

  await updateDoc(docRef, {
    status: decision,
    rejectReason: decision === 'Rechazado' ? rejectReason!.trim() : null,
    auditDate: new Date().toISOString(),
    auditorRole: 'Dirección de Relación con el Ciudadano'
  });
}

/**
 * Deletes an evidence. Allowed only for the creator, and only if it is in 'Pendiente Revisión'.
 * 
 * @param appId - The application ID.
 * @param evidenceId - The ID of the evidence to delete.
 * @param userProfile - The user requesting deletion.
 */
export async function deleteEvidence(
  appId: string,
  evidenceId: string,
  userProfile: UserProfile
): Promise<void> {
  const docRef = getEvidenceDocRef(appId, evidenceId);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) {
    throw new Error('Evidence does not exist.');
  }

  const currentData = docSnap.data() as ItaEvidence;

  if (currentData.userId !== userProfile.uid) {
    throw new Error('You do not have permission to delete this evidence.');
  }

  if (currentData.status !== 'Pendiente Revisión') {
    throw new Error('Only evidences in "Pendiente Revisión" status can be deleted.');
  }

  await deleteDoc(docRef);
}

/**
 * Helper to get the reference of the config doc:
 * artifacts/{appId}/public/data/ita_configs/lists
 */
function getConfigDocRef(appId: string) {
  return doc(db, 'artifacts', appId, 'public', 'data', 'ita_configs', 'lists');
}

/**
 * Fetches the lists configuration document.
 * 
 * @param appId - The application ID.
 * @returns The configuration data or null if not found.
 */
export async function getConfigDoc(appId: string): Promise<any | null> {
  const docRef = getConfigDocRef(appId);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return docSnap.data();
  }
  return null;
}

/**
 * Updates the lists configuration document. Allowed only for drc_auditor.
 * 
 * @param appId - The application ID.
 * @param data - The configuration data object.
 * @param userProfile - The user requesting update.
 */
export async function updateConfigDoc(
  appId: string,
  data: { areas: string[]; numerals: { code: string; label: string }[]; actividades: string[] },
  userProfile: UserProfile
): Promise<void> {
  if (userProfile.role !== 'drc_auditor') {
    throw new Error('Only DRC Auditors can modify the configuration.');
  }
  const docRef = getConfigDocRef(appId);
  await setDoc(docRef, data);
}

// ==========================================
// ITA PERIODS (Vigencias Anuales)
// artifacts/{appId}/public/data/ita_periods
// ==========================================

export function getPeriodsCollectionRef(appId: string) {
  return collection(db, 'artifacts', appId, 'public', 'data', 'ita_periods');
}

export async function getItaPeriods(appId: string): Promise<any[]> {
  const colRef = getPeriodsCollectionRef(appId);
  const snapshot = await getDocs(colRef);
  const periods: any[] = [];
  snapshot.forEach(docSnap => {
    periods.push({ id: docSnap.id, ...docSnap.data() });
  });
  periods.sort((a, b) => b.year - a.year);
  return periods;
}

export async function createItaPeriod(
  appId: string,
  year: number,
  title: string,
  isCurrent: boolean,
  userProfile: UserProfile
): Promise<any> {
  if (userProfile.role !== 'drc_auditor') {
    throw new Error('Solo los auditores DRC pueden crear vigencias.');
  }

  const periodId = `VIGENCIA_${year}`;
  const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'ita_periods', periodId);

  const periodData = {
    id: periodId,
    year,
    title,
    isCurrent,
    createdDate: new Date().toISOString()
  };

  await setDoc(docRef, periodData);
  return periodData;
}

// ==========================================
// ITA NUMERALS (Parametrización por Numeral)
// artifacts/{appId}/public/data/ita_numerals
// ==========================================

export function getNumeralsCollectionRef(appId: string) {
  return collection(db, 'artifacts', appId, 'public', 'data', 'ita_numerals');
}

export async function getItaNumerals(
  appId: string,
  periodId?: string,
  assignedUserId?: string,
  year?: number
): Promise<any[]> {
  const colRef = getNumeralsCollectionRef(appId);
  let q = query(colRef);

  if (periodId) {
    q = query(colRef, where('periodId', '==', periodId));
  } else if (year) {
    q = query(colRef, where('year', '==', year));
  }

  const snapshot = await getDocs(q);
  let numerals: any[] = [];
  snapshot.forEach(docSnap => {
    numerals.push({ id: docSnap.id, ...docSnap.data() });
  });

  if (assignedUserId) {
    numerals = numerals.filter(n => n.assignedUserId === assignedUserId);
  }

  numerals.sort((a, b) => (a.code || '').localeCompare(b.code || '', undefined, { numeric: true }));
  return numerals;
}

export async function createItaNumeral(
  appId: string,
  numeralData: Omit<any, 'id'>,
  userProfile: UserProfile
): Promise<any> {
  if (userProfile.role !== 'drc_auditor') {
    throw new Error('Solo los auditores DRC pueden crear numerales.');
  }

  const colRef = getNumeralsCollectionRef(appId);
  const newDocRef = doc(colRef);

  const fullNumeral = {
    ...numeralData,
    id: newDocRef.id
  };

  await setDoc(newDocRef, fullNumeral);
  return fullNumeral;
}

export async function updateItaNumeral(
  appId: string,
  numeralId: string,
  numeralData: Partial<any>,
  userProfile: UserProfile
): Promise<void> {
  if (userProfile.role !== 'drc_auditor') {
    throw new Error('Solo los auditores DRC pueden actualizar numerales.');
  }

  const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'ita_numerals', numeralId);
  await updateDoc(docRef, numeralData);
}

export async function deleteItaNumeral(
  appId: string,
  numeralId: string,
  userProfile: UserProfile
): Promise<void> {
  if (userProfile.role !== 'drc_auditor') {
    throw new Error('Solo los auditores DRC pueden eliminar numerales.');
  }

  const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'ita_numerals', numeralId);
  await deleteDoc(docRef);
}

export async function duplicateItaMatrix(
  appId: string,
  sourcePeriodId: string,
  targetPeriodId: string,
  targetYear: number,
  userProfile: UserProfile
): Promise<number> {
  if (userProfile.role !== 'drc_auditor') {
    throw new Error('Solo los auditores DRC pueden duplicar la matriz.');
  }

  const sourceNumerals = await getItaNumerals(appId, sourcePeriodId);
  if (sourceNumerals.length === 0) {
    throw new Error(`No se encontraron numerales en la vigencia origen ${sourcePeriodId}.`);
  }

  const colRef = getNumeralsCollectionRef(appId);
  let count = 0;

  for (const item of sourceNumerals) {
    const newDocRef = doc(colRef);
    const duplicatedItem = {
      ...item,
      id: newDocRef.id,
      periodId: targetPeriodId,
      year: targetYear
    };
    await setDoc(newDocRef, duplicatedItem);
    count++;
  }

  return count;
}

export async function getMisionalUsers(): Promise<UserProfile[]> {
  const usersRef = collection(db, 'users');
  const q = query(usersRef, where('role', '==', 'area_misional'));
  const snapshot = await getDocs(q);
  const users: UserProfile[] = [];
  snapshot.forEach(docSnap => {
    users.push(docSnap.data() as UserProfile);
  });
  return users;
}

