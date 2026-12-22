export type SnowIntensity = "gentle" | "normal" | "heavy";

export type FestiveTrackId =
  | "jingle-bells"
  | "silent-night"
  | "merry-christmas"
  | "deck-the-halls"
  | "auld-lang-syne"
  | "spring-blossom";

export interface FestivePreferences {
  snowEnabled: boolean;
  snowIntensity: SnowIntensity;
  sleighEnabled: boolean;
  musicEnabled: boolean;
  shuffleEnabled: boolean;
  volume: number;
  trackId: FestiveTrackId;
}

const STORAGE_KEY = "nodeshell_festive_preferences";
export const FESTIVE_PREFERENCES_EVENT = "nodeshell:festive-preferences-change";

const VALID_INTENSITIES = new Set<SnowIntensity>(["gentle", "normal", "heavy"]);
const VALID_TRACKS = new Set<FestiveTrackId>([
  "jingle-bells",
  "silent-night",
  "merry-christmas",
  "deck-the-halls",
  "auld-lang-syne",
  "spring-blossom",
]);

export const DEFAULT_FESTIVE_PREFERENCES: FestivePreferences = Object.freeze({
  snowEnabled: true,
  snowIntensity: "normal",
  sleighEnabled: true,
  musicEnabled: true,
  shuffleEnabled: true,
  volume: 0.36,
  trackId: "jingle-bells",
});

let cachedRaw: string | null | undefined;
let cachedSnapshot: FestivePreferences = DEFAULT_FESTIVE_PREFERENCES;

function clampVolume(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_FESTIVE_PREFERENCES.volume;
  }
  return Math.min(1, Math.max(0, Math.round(value * 100) / 100));
}

function parsePreferences(raw: string | null): FestivePreferences {
  if (!raw) return DEFAULT_FESTIVE_PREFERENCES;
  try {
    const parsed = JSON.parse(raw) as Partial<FestivePreferences>;
    return Object.freeze({
      snowEnabled:
        typeof parsed.snowEnabled === "boolean"
          ? parsed.snowEnabled
          : DEFAULT_FESTIVE_PREFERENCES.snowEnabled,
      snowIntensity: VALID_INTENSITIES.has(parsed.snowIntensity as SnowIntensity)
        ? (parsed.snowIntensity as SnowIntensity)
        : DEFAULT_FESTIVE_PREFERENCES.snowIntensity,
      sleighEnabled:
        typeof parsed.sleighEnabled === "boolean"
          ? parsed.sleighEnabled
          : DEFAULT_FESTIVE_PREFERENCES.sleighEnabled,
      musicEnabled:
        typeof parsed.musicEnabled === "boolean"
          ? parsed.musicEnabled
          : DEFAULT_FESTIVE_PREFERENCES.musicEnabled,
      shuffleEnabled:
        typeof parsed.shuffleEnabled === "boolean"
          ? parsed.shuffleEnabled
          : DEFAULT_FESTIVE_PREFERENCES.shuffleEnabled,
      volume: clampVolume(parsed.volume),
      trackId: VALID_TRACKS.has(parsed.trackId as FestiveTrackId)
        ? (parsed.trackId as FestiveTrackId)
        : DEFAULT_FESTIVE_PREFERENCES.trackId,
    });
  } catch {
    return DEFAULT_FESTIVE_PREFERENCES;
  }
}

export function getServerFestivePreferences(): FestivePreferences {
  return DEFAULT_FESTIVE_PREFERENCES;
}

/**
 * Returns a referentially stable snapshot suitable for React's useSyncExternalStore.
 */
export function getFestivePreferences(): FestivePreferences {
  if (typeof window === "undefined") return DEFAULT_FESTIVE_PREFERENCES;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedSnapshot;
    }
    cachedRaw = raw;
    cachedSnapshot = parsePreferences(raw);
    return cachedSnapshot;
  } catch {
    return cachedSnapshot;
  }
}

export function saveFestivePreferences(
  changes: Partial<FestivePreferences>,
): FestivePreferences {
  const current = getFestivePreferences();
  const next: FestivePreferences = Object.freeze({
    snowEnabled:
      typeof changes.snowEnabled === "boolean"
        ? changes.snowEnabled
        : current.snowEnabled,
    snowIntensity: VALID_INTENSITIES.has(changes.snowIntensity as SnowIntensity)
      ? (changes.snowIntensity as SnowIntensity)
      : current.snowIntensity,
    sleighEnabled:
      typeof changes.sleighEnabled === "boolean"
        ? changes.sleighEnabled
        : current.sleighEnabled,
    musicEnabled:
      typeof changes.musicEnabled === "boolean"
        ? changes.musicEnabled
        : current.musicEnabled,
    shuffleEnabled:
      typeof changes.shuffleEnabled === "boolean"
        ? changes.shuffleEnabled
        : current.shuffleEnabled,
    volume:
      changes.volume !== undefined ? clampVolume(changes.volume) : current.volume,
    trackId: VALID_TRACKS.has(changes.trackId as FestiveTrackId)
      ? (changes.trackId as FestiveTrackId)
      : current.trackId,
  });

  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedSnapshot = next;

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota or private browsing errors
    }
    window.dispatchEvent(
      new CustomEvent<FestivePreferences>(FESTIVE_PREFERENCES_EVENT, {
        detail: next,
      }),
    );
  }

  return next;
}

export function subscribeFestivePreferences(
  listener: () => void,
): () => void {
  if (typeof window === "undefined") return () => {};

  const handleCustom = () => {
    listener();
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) {
      cachedRaw = undefined;
      listener();
    }
  };

  window.addEventListener(FESTIVE_PREFERENCES_EVENT, handleCustom);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(FESTIVE_PREFERENCES_EVENT, handleCustom);
    window.removeEventListener("storage", handleStorage);
  };
}
