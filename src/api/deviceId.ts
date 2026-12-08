const DEVICE_ID_KEY = 'nua.deviceId';

let cached: string | null = null;

export function createUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    return (char === 'x' ? random : (random & 0x3) | 0x8).toString(16);
  });
}

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

// The web keeps the id in localStorage; native apps hold it only while running until a storage library is agreed on.
export function getDeviceId(): string {
  if (cached) return cached;

  const store = storage();
  const saved = store?.getItem(DEVICE_ID_KEY);
  cached = saved || createUuid();
  if (!saved) store?.setItem(DEVICE_ID_KEY, cached);

  return cached;
}
