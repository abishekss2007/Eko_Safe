/** Every localStorage key the app uses, in one place so names never drift. */
export const STORAGE_KEYS = {
  place: "ekosafe.place",
  recentPlaces: "ekosafe.recentPlaces",
  impact: "ekosafe.impact",
  lifestyle: "ekosafe.lifestyle",
  language: "ekosafe.language",
  theme: "ekosafe.theme",
  historyDays: "ekosafe.historyDays",
} as const;

/** Prefix used before the app was renamed EkoSafe. */
const LEGACY_PREFIX = "saanssafe.";

/**
 * Move data saved under the old prefix to the current keys, once, so returning users keep their place,
 * family routine, impact log and settings. Never overwrites a value already saved under a new key.
 */
export function migrateLegacyStorage(storage: Storage = window.localStorage): void {
  try {
    for (const key of Object.values(STORAGE_KEYS)) {
      const legacy = LEGACY_PREFIX + key.slice(key.indexOf(".") + 1);
      const old = storage.getItem(legacy);
      if (old === null) continue;
      if (storage.getItem(key) === null) storage.setItem(key, old);
      storage.removeItem(legacy);
    }
  } catch {
    // Storage disabled (private mode): nothing to migrate.
  }
}
