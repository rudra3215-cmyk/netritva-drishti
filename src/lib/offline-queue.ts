"use client";

/**
 * Offline queue for the field form. Every report goes into IndexedDB first, then
 * is sent when the phone is online. The server ignores a second copy of the same
 * report (client_ref), so a retry after a dropped connection is safe.
 */
export type QueueKind = "field" | "turnout";
export type QueueItem = {
  client_ref: string;
  kind: QueueKind;
  payload: Record<string, unknown>;
  label: string;
  queued_at: string;
  error?: string;
};

const DB = "drishti-offline";
const STORE = "queue";
const ENDPOINT: Record<QueueKind, string> = { field: "/api/field-reports", turnout: "/api/turnout" };

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "client_ref" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const r = fn(db.transaction(STORE, mode).objectStore(STORE));
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

export const enqueue = (item: QueueItem) => tx("readwrite", (s) => s.put(item));
export const listQueue = async () => ((await tx("readonly", (s) => s.getAll())) as QueueItem[]).sort((a, b) => a.queued_at.localeCompare(b.queued_at));
export const removeItem = (ref: string) => tx("readwrite", (s) => s.delete(ref));

let syncing: Promise<{ sent: number; failed: number }> | null = null;

/** Sends what is queued. Network errors leave items queued; a refusal from the server is kept with its reason. */
export function syncQueue(): Promise<{ sent: number; failed: number }> {
  if (syncing) return syncing;
  syncing = (async () => {
    let sent = 0;
    let failed = 0;
    for (const item of await listQueue()) {
      if (!navigator.onLine) break;
      try {
        const res = await fetch(ENDPOINT[item.kind], { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(item.payload) });
        if (res.ok) {
          await removeItem(item.client_ref);
          sent++;
        } else if (res.status >= 400 && res.status < 500 && res.status !== 401 && res.status !== 408 && res.status !== 429) {
          const j = (await res.json().catch(() => ({}))) as { error?: string };
          await enqueue({ ...item, error: j.error ?? `Refused (${res.status})` });
          failed++;
        } else break; // signed out or server trouble: try again later
      } catch {
        break; // offline after all
      }
    }
    return { sent, failed };
  })().finally(() => {
    syncing = null;
  });
  return syncing;
}

/** Shrinks a photo to at most 1280 px on the long side, as JPEG, so it fits the queue and a slow line. */
export async function shrinkPhoto(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}
