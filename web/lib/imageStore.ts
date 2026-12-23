// Local, per-browser store for diagnosis images, kept in IndexedDB.
//
// The project's rule is that leaf photos never leave the browser, so they are NOT uploaded to
// Firebase. Instead each image is saved here, keyed by the Firestore prediction document id, so the
// "My diagnoses" history can show a thumbnail next to the label and confidence we did save.
//
// Consequences the UI must respect: the history of images is per-device and per-browser (it will not
// appear on another computer), and clearing the browser's site data erases it. The Firestore record
// (label + confidence) is the durable part; the image is a local convenience.

const DB_NAME = "tobacco-diagnosis";
const STORE = "images";
const DB_VERSION = 1;

function hasIndexedDb(): boolean {
  return typeof indexedDB !== "undefined";
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Could not open the local image store."));
  });
}

async function withStore<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error("Local image store request failed."));
    });
  } finally {
    db.close();
  }
}

/** Save (or replace) the image for a prediction. Never throws: a failed save just means no thumbnail. */
export async function saveImage(id: string, blob: Blob): Promise<void> {
  if (!hasIndexedDb()) return;
  try {
    await withStore("readwrite", (s) => s.put(blob, id));
  } catch {
    // Storage full or blocked (private mode): the history still works without the picture.
  }
}

/** Return the stored image for a prediction, or null if there is none in this browser. */
export async function getImage(id: string): Promise<Blob | null> {
  if (!hasIndexedDb()) return null;
  try {
    const blob = await withStore<Blob | undefined>("readonly", (s) => s.get(id) as IDBRequest<Blob | undefined>);
    return blob ?? null;
  } catch {
    return null;
  }
}

/** Remove the image for a prediction (used when a history entry is deleted). */
export async function deleteImage(id: string): Promise<void> {
  if (!hasIndexedDb()) return;
  try {
    await withStore("readwrite", (s) => s.delete(id));
  } catch {
    // Nothing we can do, and nothing depends on it succeeding.
  }
}
