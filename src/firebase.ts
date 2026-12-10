import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  type Timestamp,
  type Unsubscribe
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
// Shared (default) Firestore database in campsite-swe (via getFirestore(app) without firestoreDatabaseId)
export const defaultDb = getFirestore(app);
export const db =
  firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
    ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
    : defaultDb;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map(provider => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();

// Blueprint-synchronized constants for PlusGrant validation
export const PLUS_GRANT_EMAIL_MAX_LENGTH = 120;
export const PLUS_GRANT_NOTE_MAX_LENGTH = 120;
export const PLUS_GRANT_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface PlusGrantRecord {
  id: string;
  email: string;
  note?: string;
  grantedByUid: string;
  grantedByEmail: string;
  active: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export function normalizeGrantEmail(rawEmail: string): string {
  return rawEmail.trim().toLowerCase().slice(0, PLUS_GRANT_EMAIL_MAX_LENGTH);
}

export function isValidGrantEmail(email: string): boolean {
  return (
    email.length >= 5 &&
    email.length <= PLUS_GRANT_EMAIL_MAX_LENGTH &&
    PLUS_GRANT_EMAIL_REGEX.test(email)
  );
}

// Standard RFC 6234 SHA-256 fallback (used only if WebCrypto subtle is unavailable)
function sha256FallbackHex(input: string): string {
  const utf8 = new TextEncoder().encode(input);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const bitLen = utf8.length * 8;
  const totalLen = Math.ceil((utf8.length + 9) / 64) * 64;
  const buf = new Uint8Array(totalLen);
  buf.set(utf8);
  buf[utf8.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(totalLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(totalLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }
  return Array.from(H).map(x => x.toString(16).padStart(8, '0')).join('');
}

export async function emailToGrantId(normalizedEmail: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(normalizedEmail);
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
  return sha256FallbackHex(normalizedEmail);
}

function hasUserDocPlusAccess(data?: Record<string, unknown>): boolean {
  return data?.isAllAccessPlus === true || data?.isPlus === true;
}

/**
 * Reads and ensures a user profile document exists at users/{uid} in the shared (default)
 * Firestore database of campsite-swe for both Google and Email/Password users.
 * Never overwrites existing isPlus / isAllAccessPlus flags.
 */
export async function syncUserInDefaultDb(firebaseUser: {
  uid: string;
  email?: string | null;
  displayName?: string | null;
}): Promise<boolean> {
  const cleanUid = firebaseUser.uid.trim();
  if (!cleanUid) return false;

  const docPath = `users/${cleanUid}`;
  const userRef = doc(defaultDb, 'users', cleanUid);
  const cleanEmail = (firebaseUser.email || '').trim().toLowerCase().slice(0, 120);
  const cleanDisplayName = (firebaseUser.displayName || (cleanEmail ? cleanEmail.split('@')[0] : '')).trim().slice(0, 100);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (!snap.exists()) {
    const createPayload: Record<string, unknown> = {
      uid: cleanUid,
      isPlus: false,
      isAllAccessPlus: false,
      updatedAt: serverTimestamp(),
    };
    if (cleanEmail) createPayload.email = cleanEmail;
    if (cleanDisplayName) createPayload.displayName = cleanDisplayName;
    try {
      await setDoc(userRef, createPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
    return false;
  }

  const existingData = snap.data() as Record<string, unknown>;
  const needsEmailUpdate = Boolean(cleanEmail && existingData.email !== cleanEmail);
  const needsNameUpdate = Boolean(cleanDisplayName && existingData.displayName !== cleanDisplayName);
  if (needsEmailUpdate || needsNameUpdate) {
    const updatePayload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (cleanEmail) updatePayload.email = cleanEmail;
    if (cleanDisplayName) updatePayload.displayName = cleanDisplayName;
    try {
      await updateDoc(userRef, updatePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  }

  return hasUserDocPlusAccess(existingData);
}

/**
 * Checks whether the signed-in user has Pro/Plus access via users/{uid} in Firestore
 * (users/{uid}.isAllAccessPlus === true || users/{uid}.isPlus === true),
 * checking both the shared (default) database in campsite-swe and this app's Firestore database.
 */
export async function checkUserFirestorePlus(uid: string): Promise<boolean> {
  const cleanUid = uid.trim();
  if (!cleanUid) return false;

  const docPath = `users/${cleanUid}`;
  let hasDefaultPlus = false;

  // 1. Check (default) database in campsite-swe (no firestoreDatabaseId)
  try {
    const defaultSnap = await getDoc(doc(defaultDb, 'users', cleanUid));
    if (defaultSnap.exists() && hasUserDocPlusAccess(defaultSnap.data() as Record<string, unknown>)) {
      hasDefaultPlus = true;
    }
  } catch (err) {
    console.warn('Default campsite-swe users/{uid} check error:', err);
  }

  if (hasDefaultPlus) return true;

  // 2. Fall back to applet-specific database if different
  if (db !== defaultDb) {
    try {
      const snap = await getDoc(doc(db, 'users', cleanUid));
      if (snap.exists() && hasUserDocPlusAccess(snap.data() as Record<string, unknown>)) {
        return true;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, docPath);
    }
  }

  return false;
}

/**
 * Real-time listener on users/{uid} in the (default) Firestore database of campsite-swe
 * (via getFirestore(app) without firestoreDatabaseId) for isAllAccessPlus === true || isPlus === true.
 */
export function subscribeUserFirestorePlus(
  uid: string,
  onUpdate: (hasActivePlus: boolean) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const cleanUid = uid.trim();
  if (!cleanUid) {
    onUpdate(false);
    return () => {};
  }

  let disposed = false;
  let defaultPlus = false;
  let appletDbPlus = false;
  const emit = () => {
    if (!disposed) onUpdate(defaultPlus || appletDbPlus);
  };

  const docPath = `users/${cleanUid}`;

  // 1. Primary listener on (default) database in campsite-swe
  const unsubDefault = onSnapshot(
    doc(defaultDb, 'users', cleanUid),
    snap => {
      defaultPlus = snap.exists() && hasUserDocPlusAccess(snap.data() as Record<string, unknown>);
      emit();
    },
    error => {
      if (disposed) return;
      try {
        handleFirestoreError(error, OperationType.GET, docPath);
      } catch (wrapped) {
        if (onError) onError(wrapped as Error);
      }
    }
  );

  // 2. Secondary listener if applet uses a dedicated database ID
  let unsubAppletDb: Unsubscribe | null = null;
  if (db !== defaultDb) {
    unsubAppletDb = onSnapshot(
      doc(db, 'users', cleanUid),
      snap => {
        appletDbPlus = snap.exists() && hasUserDocPlusAccess(snap.data() as Record<string, unknown>);
        emit();
      },
      err => {
        if (disposed) return;
        console.warn('Applet db users/{uid} listener skipped:', err);
        appletDbPlus = false;
        emit();
      }
    );
  }

  return () => {
    disposed = true;
    unsubDefault();
    if (unsubAppletDb) {
      unsubAppletDb();
      unsubAppletDb = null;
    }
  };
}

/**
 * Checks whether the currently signed-in verified Google user has an active Plus grant
 * via direct deterministic SHA-256 document ID lookup (no list query required).
 */
export async function checkUserPlusGrant(userEmail: string): Promise<boolean> {
  const normalized = normalizeGrantEmail(userEmail);
  if (!isValidGrantEmail(normalized)) return false;

  const grantId = await emailToGrantId(normalized);
  const docPath = `plusGrants/${grantId}`;
  try {
    const snap = await getDoc(doc(db, 'plusGrants', grantId));
    if (!snap.exists()) return false;
    const data = snap.data();
    return data?.active === true;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

/**
 * Real-time listener on the currently signed-in user's own deterministic Plus grant document.
 * Unlocks Campingchefen Plus immediately even if the user was already signed in when the admin added their email.
 */
export function subscribeOwnPlusGrant(
  userEmail: string,
  onUpdate: (hasActivePlus: boolean) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const normalized = normalizeGrantEmail(userEmail);
  if (!isValidGrantEmail(normalized)) {
    onUpdate(false);
    return () => {};
  }

  let disposed = false;
  let unsubscribeDoc: Unsubscribe | null = null;

  emailToGrantId(normalized)
    .then(grantId => {
      if (disposed) return;
      const docPath = `plusGrants/${grantId}`;
      unsubscribeDoc = onSnapshot(
        doc(db, 'plusGrants', grantId),
        snap => {
          if (disposed) return;
          onUpdate(snap.exists() && snap.data()?.active === true);
        },
        error => {
          if (disposed) return;
          try {
            handleFirestoreError(error, OperationType.GET, docPath);
          } catch (wrapped) {
            if (onError) onError(wrapped as Error);
          }
        }
      );
    })
    .catch(err => {
      if (!disposed && onError) {
        onError(err instanceof Error ? err : new Error(String(err)));
      }
    });

  return () => {
    disposed = true;
    if (unsubscribeDoc) {
      unsubscribeDoc();
      unsubscribeDoc = null;
    }
  };
}

/**
 * Admin-only real-time listener for all manual Plus grants.
 */
export function subscribePlusGrants(
  onUpdate: (grants: PlusGrantRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'plusGrants';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    snapshot => {
      const items: PlusGrantRecord[] = snapshot.docs.map(d => {
        const data = d.data();
        return {
          id: d.id,
          email: String(data.email || ''),
          note: typeof data.note === 'string' ? data.note : undefined,
          grantedByUid: String(data.grantedByUid || ''),
          grantedByEmail: String(data.grantedByEmail || ''),
          active: data.active === true,
          createdAt: (data.createdAt as Timestamp) ?? null,
          updatedAt: (data.updatedAt as Timestamp) ?? null,
        };
      });
      onUpdate(items);
    },
    error => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) onError(wrapped as Error);
      }
    }
  );
}

/**
 * Admin-only: Grants (or re-activates) Campingchefen Plus for a given email address.
 */
export async function grantPlusToEmail(rawEmail: string, rawNote?: string): Promise<string> {
  const normalized = normalizeGrantEmail(rawEmail);
  if (!isValidGrantEmail(normalized)) {
    throw new Error('Ogiltig e-postadress. Ange en giltig e-postadress (t.ex. namn@gmail.com).');
  }

  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.email || !currentUser.emailVerified) {
    throw new Error('Du måste vara inloggad som verifierad administratör.');
  }

  const cleanNote = (rawNote ?? '').trim().slice(0, PLUS_GRANT_NOTE_MAX_LENGTH);
  const grantId = await emailToGrantId(normalized);
  const docPath = `plusGrants/${grantId}`;
  const grantRef = doc(db, 'plusGrants', grantId);

  let existsAlready = false;
  try {
    const snap = await getDoc(grantRef);
    existsAlready = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (existsAlready) {
    try {
      const updatePayload: Record<string, unknown> = {
        active: true,
        updatedAt: serverTimestamp(),
      };
      if (cleanNote) {
        updatePayload.note = cleanNote;
      }
      await updateDoc(grantRef, updatePayload);
      return normalized;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  } else {
    try {
      const createPayload: Record<string, unknown> = {
        email: normalized,
        grantedByUid: currentUser.uid,
        grantedByEmail: currentUser.email.trim().toLowerCase(),
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (cleanNote) {
        createPayload.note = cleanNote;
      }
      await setDoc(grantRef, createPayload);
      return normalized;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  }
}

/**
 * Admin-only: Toggle whether an existing Plus grant is active or paused.
 */
export async function togglePlusGrantActive(grantId: string, active: boolean): Promise<void> {
  const docPath = `plusGrants/${grantId}`;
  try {
    await updateDoc(doc(db, 'plusGrants', grantId), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

/**
 * Admin-only: Permanently remove a manual Plus grant.
 */
export async function revokePlusGrant(grantId: string): Promise<void> {
  const docPath = `plusGrants/${grantId}`;
  try {
    await deleteDoc(doc(db, 'plusGrants', grantId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
