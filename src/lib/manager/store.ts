/*
 * Storage port and its IndexedDB adapter. The whole dataset is one document, so
 * every write is atomic; a native application can implement the same port with
 * SQLite. Privacy: only this module writes financial data, and only after
 * consent. The database is not encrypted (docs/PRIVACY.md).
 */
import { readDataset } from './migrations';
import type { Dataset } from './model';

export interface Stored {
  data: Dataset;
  /** Grows with every write; a stale writer is refused. */
  revision: number;
}

export interface ManagerStore {
  /** Null when nothing was ever stored. Never creates the database. */
  load(): Promise<Stored | null>;
  /** `revision` is the one loaded, or 0 for the first write or a replacement. */
  save(data: Dataset, revision: number | 'replace'): Promise<number>;
  clear(): Promise<void>;
}

/** Another window wrote in the meantime: reload instead of overwriting it. */
export class StaleError extends Error {}

export const DATABASE = 'enclaro-manager';
const OBJECTS = 'data';
const KEY = 'dataset';

const result = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

function open(): Promise<IDBDatabase> {
  const request = indexedDB.open(DATABASE, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(OBJECTS);
  return result(request);
}

async function exists(): Promise<boolean> {
  // Without `databases()` the check is skipped: opening then creates an empty,
  // data-free database.
  if (!indexedDB.databases) return true;
  return (await indexedDB.databases()).some((d) => d.name === DATABASE);
}

export const indexedDbStore: ManagerStore = {
  async load() {
    if (!(await exists())) return null;
    const db = await open();
    try {
      const raw = await result<{ data: unknown; revision: number } | undefined>(
        db.transaction(OBJECTS).objectStore(OBJECTS).get(KEY),
      );
      // Migrated in memory; it is written back with the next change.
      return raw
        ? { data: readDataset(raw.data), revision: raw.revision }
        : null;
    } finally {
      db.close();
    }
  },

  async save(data, revision) {
    const checked = readDataset(data);
    const db = await open();
    try {
      return await new Promise<number>((resolve, reject) => {
        const transaction = db.transaction(OBJECTS, 'readwrite');
        const objects = transaction.objectStore(OBJECTS);
        const current = objects.get(KEY);
        let next = 0;
        let stale = false;
        current.onsuccess = () => {
          const found =
            (current.result as { revision: number } | undefined)?.revision ?? 0;
          if (revision !== 'replace' && revision !== found) {
            stale = true;
            transaction.abort();
            return;
          }
          next = found + 1;
          objects.put({ data: checked, revision: next }, KEY);
        };
        transaction.oncomplete = () => resolve(next);
        transaction.onabort = () =>
          reject(stale ? new StaleError() : transaction.error);
      });
    } finally {
      db.close();
    }
  },

  async clear() {
    await result(indexedDB.deleteDatabase(DATABASE));
  },
};
