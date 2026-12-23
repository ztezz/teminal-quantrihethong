import { apiClient, ApiError } from "./api";
import {
  FESTIVE_SERVER_CONFIG_EVENT,
  normalizeFestiveMusicConfig,
  type FestiveMusicConfig,
} from "@/lib/festive-music";

const LOCAL_CACHE_KEY = "nodeshell_festive_music_config_cache";

interface FestiveMusicApiResponse {
  success?: boolean;
  theme?: string;
  autoPlay?: boolean;
  activeAlbumId?: string | null;
  tetAlbumId?: string | null;
  albums?: unknown;
}

export interface FestiveMusicLoadResult {
  config: FestiveMusicConfig;
  source: "server" | "local";
  warning?: string;
}

export interface FestiveMusicSaveResult {
  config: FestiveMusicConfig;
  savedTo: "server" | "local";
  warning?: string;
}

export function readLocalFestiveMusicConfig(): FestiveMusicConfig {
  if (typeof window === "undefined") {
    return { theme: "christmas", autoPlay: true, activeAlbumId: null, tetAlbumId: null, albums: [] };
  }
  try {
    const raw = localStorage.getItem(LOCAL_CACHE_KEY);
    if (!raw) {
      return { theme: "christmas", autoPlay: true, activeAlbumId: null, tetAlbumId: null, albums: [] };
    }
    return normalizeFestiveMusicConfig(JSON.parse(raw));
  } catch {
    return { theme: "christmas", autoPlay: true, activeAlbumId: null, tetAlbumId: null, albums: [] };
  }
}

export function writeLocalFestiveMusicConfig(config: FestiveMusicConfig): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function broadcastFestiveMusicConfig(config: FestiveMusicConfig): void {
  if (typeof window === "undefined") return;
  writeLocalFestiveMusicConfig(config);
  window.dispatchEvent(
    new CustomEvent<FestiveMusicConfig>(FESTIVE_SERVER_CONFIG_EVENT, {
      detail: config,
    }),
  );
}

export function subscribeFestiveMusicConfig(
  listener: (config: FestiveMusicConfig) => void,
): () => void {
  if (typeof window === "undefined") return () => {};

  const handleCustom = (event: Event) => {
    const detail = (event as CustomEvent<FestiveMusicConfig>).detail;
    if (detail) {
      listener(normalizeFestiveMusicConfig(detail));
    }
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key === LOCAL_CACHE_KEY) {
      listener(readLocalFestiveMusicConfig());
    }
  };

  window.addEventListener(FESTIVE_SERVER_CONFIG_EVENT, handleCustom);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(FESTIVE_SERVER_CONFIG_EVENT, handleCustom);
    window.removeEventListener("storage", handleStorage);
  };
}

export async function fetchPublicFestiveMusicConfig(): Promise<FestiveMusicConfig> {
  try {
    const result = await apiClient.request<FestiveMusicApiResponse>(
      "/api/festive/music",
      { cache: "no-store" },
    );
    if (result && typeof result === "object" && Array.isArray(result.albums)) {
      const normalized = normalizeFestiveMusicConfig(result);
      writeLocalFestiveMusicConfig(normalized);
      return normalized;
    }
  } catch {
    // Fall back to locally cached config if backend is older or offline
  }
  return readLocalFestiveMusicConfig();
}

export async function fetchAdminFestiveMusicConfig(): Promise<FestiveMusicLoadResult> {
  try {
    const result = await apiClient.request<FestiveMusicApiResponse>(
      "/api/settings/festive-music",
      { cache: "no-store" },
    );
    if (result && typeof result === "object" && Array.isArray(result.albums)) {
      const normalized = normalizeFestiveMusicConfig(result);
      writeLocalFestiveMusicConfig(normalized);
      return { config: normalized, source: "server" };
    }
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      throw error;
    }
    return {
      config: readLocalFestiveMusicConfig(),
      source: "local",
      warning:
        "Backend chưa có API /api/settings/festive-music (phiên bản cũ). Album tạm lưu trên trình duyệt này cho đến khi cập nhật backend.",
    };
  }
  return {
    config: readLocalFestiveMusicConfig(),
    source: "local",
    warning:
      "Phản hồi từ backend không đúng định dạng. Đang dùng dữ liệu album lưu cục bộ trên trình duyệt.",
  };
}

export async function saveAdminFestiveMusicConfig(
  config: FestiveMusicConfig,
): Promise<FestiveMusicSaveResult> {
  const normalized = normalizeFestiveMusicConfig(config);
  try {
    const result = await apiClient.request<FestiveMusicApiResponse>(
      "/api/settings/festive-music",
      {
        method: "POST",
        cache: "no-store",
        body: normalized,
      },
    );
    if (result && typeof result === "object" && Array.isArray(result.albums)) {
      const saved = normalizeFestiveMusicConfig(result);
      broadcastFestiveMusicConfig(saved);
      return { config: saved, savedTo: "server" };
    }
  } catch (error) {
    if (error instanceof ApiError && (error.status === 400 || error.status === 401 || error.status === 403)) {
      throw error;
    }
    broadcastFestiveMusicConfig(normalized);
    return {
      config: normalized,
      savedTo: "local",
      warning:
        "Đã lưu cục bộ trên trình duyệt này. Hãy cập nhật & khởi động lại backend để đồng bộ album cho toàn bộ người dùng.",
    };
  }
  broadcastFestiveMusicConfig(normalized);
  return {
    config: normalized,
    savedTo: "local",
    warning:
      "Đã lưu cục bộ trên trình duyệt này. Hãy cập nhật & khởi động lại backend để đồng bộ album cho toàn bộ người dùng.",
  };
}
