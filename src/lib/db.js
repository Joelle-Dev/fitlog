const DB_NAME = 'fitlog-db';
const DB_VERSION = 2;

const SESSION_INDEXES = [
  ['startedAt', 'startedAt'],
  ['kind', 'kind']
];

const EXERCISE_INDEXES = [['muscle', 'muscle']];
const METRIC_INDEXES = [['date', 'date']];

let dbPromise = null;

function toPlain(value) {
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value);
    } catch (err) {
      // Vue reactive proxies cannot be structured-cloned; fall back to JSON.
    }
  }
  return JSON.parse(JSON.stringify(value));
}

function requestToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function transactionDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
  });
}

function ensureIndex(store, name, keyPath) {
  if (!store.indexNames.contains(name)) {
    store.createIndex(name, keyPath, { unique: false });
  }
}

export function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    let settled = false;

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('sessions')) {
        db.createObjectStore('sessions', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('exercises')) {
        db.createObjectStore('exercises', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('equipment')) {
        db.createObjectStore('equipment', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('plans')) {
        db.createObjectStore('plans', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('metrics')) {
        db.createObjectStore('metrics', { keyPath: 'id' });
      }

      const sessions = request.transaction.objectStore('sessions');
      for (const [name, keyPath] of SESSION_INDEXES) {
        ensureIndex(sessions, name, keyPath);
      }
      const exercises = request.transaction.objectStore('exercises');
      for (const [name, keyPath] of EXERCISE_INDEXES) {
        ensureIndex(exercises, name, keyPath);
      }
      const metrics = request.transaction.objectStore('metrics');
      for (const [name, keyPath] of METRIC_INDEXES) {
        ensureIndex(metrics, name, keyPath);
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      if (settled) {
        db.close();
        return;
      }
      settled = true;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    request.onerror = () => {
      settled = true;
      dbPromise = null;
      reject(request.error);
    };
    request.onblocked = () => {
      settled = true;
      dbPromise = null;
      reject(new Error('另一个页面还开着 fitlog，关掉它再试试吧'));
    };
  });
  return dbPromise;
}

export async function getAll(storeName) {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readonly');
  const result = await requestToPromise(tx.objectStore(storeName).getAll());
  await transactionDone(tx);
  return result;
}

export async function getAllByIndex(storeName, indexName, query = null) {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readonly');
  const result = await requestToPromise(tx.objectStore(storeName).index(indexName).getAll(query));
  await transactionDone(tx);
  return result;
}

export async function getById(storeName, id) {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readonly');
  const result = await requestToPromise(tx.objectStore(storeName).get(id));
  await transactionDone(tx);
  return result || null;
}

export async function put(storeName, value) {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readwrite');
  const plain = toPlain(value);
  await requestToPromise(tx.objectStore(storeName).put(plain));
  await transactionDone(tx);
  return plain;
}

export async function putMany(storeName, values) {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readwrite');
  const store = tx.objectStore(storeName);
  for (const value of values || []) {
    store.put(toPlain(value));
  }
  await transactionDone(tx);
  return (values || []).length;
}

export async function remove(storeName, id) {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readwrite');
  await requestToPromise(tx.objectStore(storeName).delete(id));
  await transactionDone(tx);
}

export async function clearStore(storeName) {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readwrite');
  await requestToPromise(tx.objectStore(storeName).clear());
  await transactionDone(tx);
}

export async function countOf(storeName) {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readonly');
  const result = await requestToPromise(tx.objectStore(storeName).count());
  await transactionDone(tx);
  return result;
}

export async function clearAll() {
  await Promise.all(['sessions', 'exercises', 'equipment', 'plans', 'metrics'].map(clearStore));
}
