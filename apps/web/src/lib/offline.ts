const DB_NAME = 'TypingMasterOffline';
const DB_VERSION = 1;
const STORE_NAME = 'offlineQueue';
const RESULT_STORE = 'typingResults';

interface OfflineQueueItem {
  id?: number;
  type: string;
  payload: unknown;
  createdAt: number;
  retryCount: number;
}

interface TypingResultRecord {
  id?: number;
  wpm: number;
  accuracy: number;
  rawWpm: number;
  consistency: number;
  duration: number;
  mode: string;
  characters: {
    total: number;
    correct: number;
    incorrect: number;
    missed: number;
  };
  words: {
    total: number;
    correct: number;
  };
  errorCount: number;
  completedAt: string;
  synced: boolean;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, {
          keyPath: 'id',
          autoIncrement: true,
        });
        store.createIndex('createdAt', 'createdAt', { unique: false });
        store.createIndex('type', 'type', { unique: false });
      }
      if (!db.objectStoreNames.contains(RESULT_STORE)) {
        const rStore = db.createObjectStore(RESULT_STORE, {
          keyPath: 'id',
          autoIncrement: true,
        });
        rStore.createIndex('completedAt', 'completedAt', { unique: false });
        rStore.createIndex('synced', 'synced', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function getStore(db: IDBDatabase, storeName: string, mode: IDBTransactionMode = 'readonly'): IDBObjectStore {
  const tx = db.transaction(storeName, mode);
  return tx.objectStore(storeName);
}

function dbRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveOfflineResult(result: Omit<TypingResultRecord, 'id' | 'synced'>): Promise<number> {
  const db = await openDB();
  try {
    const store = getStore(db, RESULT_STORE, 'readwrite');
    const id = await dbRequest<IDBValidKey>(store.add({ ...result, synced: false }));
    return id as number;
  } finally {
    db.close();
  }
}

export async function getOfflineResults(): Promise<TypingResultRecord[]> {
  const db = await openDB();
  try {
    const store = getStore(db, RESULT_STORE);
    const items = await dbRequest<TypingResultRecord[]>(store.getAll());
    return items;
  } finally {
    db.close();
  }
}

export async function markResultsSynced(ids: number[]): Promise<void> {
  const db = await openDB();
  try {
    const store = getStore(db, RESULT_STORE, 'readwrite');
    for (const id of ids) {
      const record = await dbRequest<TypingResultRecord | undefined>(store.get(id));
      if (record) {
        record.synced = true;
        await dbRequest(store.put(record));
      }
    }
  } finally {
    db.close();
  }
}

export async function addToQueue(item: Omit<OfflineQueueItem, 'id' | 'createdAt' | 'retryCount'>): Promise<number> {
  const db = await openDB();
  try {
    const store = getStore(db, STORE_NAME, 'readwrite');
    const id = await dbRequest<IDBValidKey>(
      store.add({ ...item, createdAt: Date.now(), retryCount: 0 }),
    );
    return id as number;
  } finally {
    db.close();
  }
}

export async function getOfflineQueue(): Promise<OfflineQueueItem[]> {
  const db = await openDB();
  try {
    const store = getStore(db, STORE_NAME);
    const items = await dbRequest<OfflineQueueItem[]>(store.getAll());
    return items.sort((a, b) => a.createdAt - b.createdAt);
  } finally {
    db.close();
  }
}

export async function removeFromQueue(id: number): Promise<void> {
  const db = await openDB();
  try {
    const store = getStore(db, STORE_NAME, 'readwrite');
    await dbRequest(store.delete(id));
  } finally {
    db.close();
  }
}

export async function clearQueue(): Promise<void> {
  const db = await openDB();
  try {
    const store = getStore(db, STORE_NAME, 'readwrite');
    await dbRequest(store.clear());
  } finally {
    db.close();
  }
}

export async function processOfflineQueue(
  processor: (item: OfflineQueueItem) => Promise<boolean>,
  options?: { maxRetries?: number },
): Promise<{ processed: number; failed: number }> {
  const maxRetries = options?.maxRetries ?? 3;
  const queue = await getOfflineQueue();
  let processed = 0;
  let failed = 0;

  for (const item of queue) {
    try {
      const success = await processor(item);
      if (success) {
        await removeFromQueue(item.id!);
        processed++;
      } else {
        failed++;
      }
    } catch {
      if (item.retryCount >= maxRetries) {
        await removeFromQueue(item.id!);
      } else {
        const db = await openDB();
        try {
          const store = getStore(db, STORE_NAME, 'readwrite');
          const record = await dbRequest<OfflineQueueItem | undefined>(store.get(item.id!));
          if (record) {
            record.retryCount++;
            await dbRequest(store.put(record));
          }
        } finally {
          db.close();
        }
      }
      failed++;
    }
  }

  return { processed, failed };
}

let onlineStatus = typeof navigator !== 'undefined' ? navigator.onLine : true;

export function isOnline(): boolean {
  return onlineStatus;
}

type NetworkChangeHandler = (online: boolean) => void;

const networkListeners = new Set<NetworkChangeHandler>();

function handleOnline() {
  onlineStatus = true;
  networkListeners.forEach((fn) => fn(true));
}

function handleOffline() {
  onlineStatus = false;
  networkListeners.forEach((fn) => fn(false));
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
}

export function onNetworkChange(handler: NetworkChangeHandler): () => void {
  networkListeners.add(handler);
  return () => {
    networkListeners.delete(handler);
  };
}

export async function getUnsyncedResults(): Promise<TypingResultRecord[]> {
  const db = await openDB();
  try {
    const store = getStore(db, RESULT_STORE);
    const index = store.index('synced');
    const items = await dbRequest<TypingResultRecord[]>(index.getAll(IDBKeyRange.only(false)));
    return items;
  } finally {
    db.close();
  }
}
