import { doc, getDoc, onSnapshot, setDoc, Unsubscribe } from 'firebase/firestore';
import { db } from '../firebase';
import { BoulderingPass, CheckInLog } from '../types';

const SYNC_ID_KEY = 'boulderpass_sync_id_v1';
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

export function generateSyncId(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let code = '';
  for (let i = 0; i < bytes.length; i++) {
    code += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return `bp-${code}`;
}

export function isValidSyncId(id: string): boolean {
  const trimmed = id.trim();
  return trimmed.length >= 10 && trimmed.length <= 64 && /^[a-zA-Z0-9_-]+$/.test(trimmed);
}

export function getInitialSyncId(): string {
  const params = new URLSearchParams(window.location.search);
  const urlId = params.get('id')?.trim();
  if (urlId && isValidSyncId(urlId)) {
    localStorage.setItem(SYNC_ID_KEY, urlId);
    return urlId;
  }

  const saved = localStorage.getItem(SYNC_ID_KEY)?.trim();
  if (saved && isValidSyncId(saved)) {
    return saved;
  }

  const fresh = generateSyncId();
  localStorage.setItem(SYNC_ID_KEY, fresh);
  return fresh;
}

export function persistSyncId(syncId: string): void {
  localStorage.setItem(SYNC_ID_KEY, syncId);
  const url = new URL(window.location.href);
  url.searchParams.set('id', syncId);
  window.history.replaceState({}, '', url.toString());
}

export interface CloudWorkspaceData {
  passes: BoulderingPass[];
  logs: CheckInLog[];
  updatedAt: string;
}

export async function pushWorkspaceToCloud(
  syncId: string,
  passes: BoulderingPass[],
  logs: CheckInLog[]
): Promise<void> {
  if (!db || !isValidSyncId(syncId)) return;
  const ref = doc(db, 'workspaces', syncId);
  // Firestore rejects `undefined` values inside nested objects; strip them cleanly.
  const payload = JSON.parse(
    JSON.stringify({
      passes,
      logs,
      updatedAt: new Date().toISOString(),
    })
  );
  await setDoc(ref, payload);
}

export async function fetchWorkspaceFromCloud(
  syncId: string
): Promise<CloudWorkspaceData | null> {
  if (!db || !isValidSyncId(syncId)) return null;
  const ref = doc(db, 'workspaces', syncId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const data = snap.data() as Partial<CloudWorkspaceData>;
  return {
    passes: Array.isArray(data.passes) ? data.passes : [],
    logs: Array.isArray(data.logs) ? data.logs : [],
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : '',
  };
}

export function subscribeWorkspace(
  syncId: string,
  onData: (data: CloudWorkspaceData | null, exists: boolean) => void,
  onError: (err: Error) => void
): Unsubscribe | null {
  if (!db || !isValidSyncId(syncId)) return null;
  const ref = doc(db, 'workspaces', syncId);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null, false);
        return;
      }
      const data = snap.data() as Partial<CloudWorkspaceData>;
      onData(
        {
          passes: Array.isArray(data.passes) ? data.passes : [],
          logs: Array.isArray(data.logs) ? data.logs : [],
          updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : '',
        },
        true
      );
    },
    (err) => onError(err)
  );
}
