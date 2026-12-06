export interface StoredMusicTrack {
  id: string;
  name: string;
  type: string;
  blob: Blob;
  added: number;
}

const DB_NAME = "ball-run-2048-assets";
const DB_VERSION = 1;
const STORE = "kv";

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE))
          db.createObjectStore(STORE, { keyPath: "key" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readValue<T>(key: string): Promise<T | null> {
  const db = await openDatabase();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, "readonly");
      const request = tx.objectStore(STORE).get(key);
      request.onsuccess = () => {
        const record = request.result as { value?: T } | undefined;
        resolve(record?.value ?? null);
      };
      request.onerror = () => resolve(null);
      tx.oncomplete = () => db.close();
      tx.onabort = () => db.close();
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function writeValue(key: string, value: unknown): Promise<boolean> {
  const db = await openDatabase();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put({ key, value });
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      db.close();
      resolve(false);
    }
  });
}

async function deleteValue(key: string): Promise<void> {
  const db = await openDatabase();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).delete(key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function loadMusicTracks(): Promise<StoredMusicTrack[]> {
  const value = await readValue<StoredMusicTrack[]>("music");
  if (!Array.isArray(value)) return [];
  return value.filter(
    (track): track is StoredMusicTrack =>
      Boolean(track) &&
      typeof track.id === "string" &&
      typeof track.name === "string" &&
      track.blob instanceof Blob,
  );
}

export function saveMusicTracks(tracks: StoredMusicTrack[]) {
  return writeValue("music", tracks);
}

export function clearMusicTracks() {
  return deleteValue("music");
}

export async function saveLogo(blob: Blob, name: string) {
  return writeValue("logo", { blob, name });
}

export async function loadLogo(): Promise<Blob | null> {
  const value = await readValue<{ blob?: Blob; name?: string }>("logo");
  return value?.blob instanceof Blob ? value.blob : null;
}

export function removeLogo() {
  return deleteValue("logo");
}
