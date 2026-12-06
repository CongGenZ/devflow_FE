/** Attachment contents live in IndexedDB; localStorage is too small for files. */
const DB_NAME = 'devflow_p2_files';
const STORE = 'files';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error('Không thể mở kho tệp của trình duyệt.'));
  });
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(STORE, mode);
    const request = action(transaction.objectStore(STORE));
    transaction.oncomplete = () => {
      db.close();
      resolve(request.result);
    };
    transaction.onabort = () => {
      db.close();
      reject(new Error('Không thể lưu tệp vào trình duyệt.'));
    };
  });
}

export const blobStore = {
  put: (id: string, blob: Blob) => run('readwrite', (store) => store.put(blob, id)),
  get: (id: string) => run<Blob | undefined>('readonly', (store) => store.get(id)),
  remove: (id: string) => run('readwrite', (store) => store.delete(id)),
};
