import type { AndroidIntentPayload, EmulatorConfig, Game, LibraryState, Platform } from '../types/launcher';
import { createSeedLibraryState } from '../data/seedLibrary';

const DB_NAME = 'kestrel_android_launcher_db';
const DB_VERSION = 1;
const STORE_STATE = 'library_state';
const STORE_COVERS = 'cover_blobs';
const LOCAL_STORAGE_FALLBACK_KEY = 'kestrel_library_state_v1';

interface StoredCoverRecord {
  id: string;
  dataUrl: string;
  fileName: string;
  mimeType: string;
  updatedAt: number;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_STATE)) {
        db.createObjectStore(STORE_STATE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_COVERS)) {
        db.createObjectStore(STORE_COVERS, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function loadLibraryState(): Promise<LibraryState> {
  try {
    const db = await openDatabase();
    return await new Promise<LibraryState>((resolve) => {
      const tx = db.transaction(STORE_STATE, 'readonly');
      const store = tx.objectStore(STORE_STATE);
      const req = store.get('main');

      req.onsuccess = () => {
        const record = req.result as { id: string; state: LibraryState } | undefined;
        if (record?.state) {
          resolve(record.state);
        } else {
          const seed = createSeedLibraryState();
          void saveLibraryState(seed);
          resolve(seed);
        }
      };

      req.onerror = () => {
        resolve(loadFromLocalStorageFallback());
      };
    });
  } catch {
    return loadFromLocalStorageFallback();
  }
}

export async function saveLibraryState(state: LibraryState): Promise<void> {
  try {
    localStorage.setItem(LOCAL_STORAGE_FALLBACK_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota limits in fallback storage; IndexedDB holds full state.
  }

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readwrite');
      const store = tx.objectStore(STORE_STATE);
      store.put({ id: 'main', state });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to save state'));
    });
  } catch {
    // Fallback already persisted to localStorage.
  }
}

function loadFromLocalStorageFallback(): LibraryState {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_FALLBACK_KEY);
    if (raw) {
      return JSON.parse(raw) as LibraryState;
    }
  } catch {
    // Ignore corrupted fallback JSON.
  }
  return createSeedLibraryState();
}

export async function saveCoverBlob(id: string, file: File): Promise<string> {
  const dataUrl = await readFileAsDataUrl(file);
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_COVERS, 'readwrite');
      const store = tx.objectStore(STORE_COVERS);
      const record: StoredCoverRecord = {
        id,
        dataUrl,
        fileName: file.name,
        mimeType: file.type || 'image/jpeg',
        updatedAt: Date.now(),
      };
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to store cover art'));
    });
  } catch {
    // DataURL still returned for immediate session rendering.
  }
  return dataUrl;
}

export async function loadAllCoverBlobs(): Promise<Record<string, string>> {
  try {
    const db = await openDatabase();
    return await new Promise<Record<string, string>>((resolve) => {
      const tx = db.transaction(STORE_COVERS, 'readonly');
      const store = tx.objectStore(STORE_COVERS);
      const req = store.getAll();
      req.onsuccess = () => {
        const records = (req.result as StoredCoverRecord[]) || [];
        const map: Record<string, string> = {};
        for (const rec of records) {
          map[rec.id] = rec.dataUrl;
        }
        resolve(map);
      };
      req.onerror = () => resolve({});
    });
  } catch {
    return {};
  }
}

export async function deleteCoverBlob(id: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_COVERS, 'readwrite');
      tx.objectStore(STORE_COVERS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Safe no-op.
  }
}

export async function resetLibraryToSeed(): Promise<LibraryState> {
  const seed = createSeedLibraryState();
  await saveLibraryState(seed);
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_COVERS, 'readwrite');
      tx.objectStore(STORE_COVERS).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Safe no-op.
  }
  return seed;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

export function buildAndroidIntentPayload(
  game: Game,
  platform: Platform | undefined,
  emulator: EmulatorConfig | undefined
): AndroidIntentPayload {
  if (game.sourceType === 'native_android') {
    const pkg = game.androidPackageName || 'com.example.game';
    const act = game.androidLaunchActivity || `${pkg}.MainActivity`;
    return {
      mode: 'native_android',
      action: 'android.intent.action.MAIN',
      categories: ['android.intent.category.LAUNCHER'],
      component: `${pkg}/${act}`,
      packageName: pkg,
      dataUri: null,
      mimeType: null,
      flags: ['FLAG_ACTIVITY_NEW_TASK', 'FLAG_ACTIVITY_RESET_TASK_IF_NEEDED'],
      extras: {},
      adbCommand: `adb shell am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n ${pkg}/${act}`,
      kotlinSnippet: `val intent = packageManager.getLaunchIntentForPackage("${pkg}")\n  ?.apply {\n    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED)\n  }\nstartActivity(intent)`,
      securityNotes: [
        'Requires <queries> package visibility or QUERY_ALL_PACKAGES on Android 11+ (API 30+).',
        'No Storage Access Framework URI needed; Android OS handles sandboxed APK launch directly.',
      ],
    };
  }

  const pkg = emulator?.packageName || 'com.emulator.package';
  const act = emulator?.activityName || `${pkg}.MainActivity`;
  const action = emulator?.intentAction || 'android.intent.action.VIEW';
  const romUri =
    game.romUri ||
    `${emulator?.romFolderUri || 'content://com.android.externalstorage.documents/tree/primary%3AROMs'}/document/${encodeURIComponent(game.romFileName || 'game.rom')}`;

  const extras: Record<string, string> = {};
  if (emulator?.uriMode === 'file_path_extra' && emulator.romUriExtraKey) {
    extras[emulator.romUriExtraKey] = romUri;
  } else if (emulator?.uriMode === 'retroarch_core') {
    extras[emulator.romUriExtraKey || 'ROM'] = romUri;
    if (emulator.corePath) {
      extras['LIBRETRO'] = emulator.corePath;
    }
    extras['CONFIGFILE'] = '/storage/emulated/0/Android/data/com.retroarch.aarch64/files/retroarch.cfg';
    extras['IME'] = 'com.android.inputmethod.latin/.LatinIME';
  }

  const usesDataUri = emulator?.uriMode === 'saf_data_uri' || !emulator;
  const extrasCli = Object.entries(extras)
    .map(([k, v]) => `--es ${k} "${v}"`)
    .join(' ');

  const adbParts = [
    `adb shell am start`,
    `-a ${action}`,
    `-n ${pkg}/${act}`,
    usesDataUri ? `-d "${romUri}"` : '',
    usesDataUri && emulator?.mimeType ? `-t "${emulator.mimeType}"` : '',
    extrasCli,
  ].filter(Boolean);

  const kotlinLines = [
    `val romUri = Uri.parse("${romUri}")`,
    `val intent = Intent("${action}").apply {`,
    `  component = ComponentName("${pkg}", "${act}")`,
    usesDataUri
      ? `  setDataAndType(romUri, "${emulator?.mimeType || 'application/octet-stream'}")`
      : null,
    ...Object.entries(extras).map(([k, v]) => `  putExtra("${k}", "${v}")`),
    `  addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION)`,
    `}`,
    `startActivity(intent)`,
  ].filter(Boolean);

  return {
    mode: 'emulator_rom',
    action,
    categories: ['android.intent.category.DEFAULT'],
    component: `${pkg}/${act}`,
    packageName: pkg,
    dataUri: usesDataUri ? romUri : null,
    mimeType: usesDataUri ? emulator?.mimeType || 'application/octet-stream' : null,
    flags: [
      'FLAG_ACTIVITY_NEW_TASK',
      'FLAG_GRANT_READ_URI_PERMISSION',
      'FLAG_GRANT_PERSISTABLE_URI_PERMISSION',
    ],
    extras,
    adbCommand: adbParts.join(' '),
    kotlinSnippet: kotlinLines.join('\n'),
    securityNotes: [
      `Platform: ${platform?.name || 'Emulated System'} via ${emulator?.name || 'Custom Emulator'}.`,
      'ROM URI acquired via ACTION_OPEN_DOCUMENT_TREE and persisted with takePersistableUriPermission().',
      'FLAG_GRANT_READ_URI_PERMISSION delegates scoped read access to the target emulator process.',
    ],
  };
}
