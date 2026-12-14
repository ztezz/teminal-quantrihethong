"use client";

import { useEffect } from "react";
import { applyUiPreferences } from "@/lib/client/preferences";

const CHUNK_RECOVERY_KEY = "nodeshell-chunk-recovery-at";
const CHUNK_RECOVERY_COOLDOWN_MS = 30_000;

function isChunkLoadFailure(reason: unknown): boolean {
  if (!reason) return false;
  if (typeof reason === "string") {
    return (
      reason.includes("ChunkLoadError") ||
      reason.includes("Loading chunk") ||
      reason.includes("Loading CSS chunk") ||
      reason.includes("Failed to fetch dynamically imported module") ||
      reason.includes("Importing a module script failed")
    );
  }
  if (typeof reason === "object") {
    const err = reason as { name?: unknown; message?: unknown };
    if (err.name === "ChunkLoadError") return true;
    if (typeof err.message === "string") return isChunkLoadFailure(err.message);
  }
  return false;
}

export function ServiceWorkerRegistration() {
  useEffect(() => {
    applyUiPreferences();

    let recovering = false;
    const triggerChunkRecovery = () => {
      if (recovering) return;
      try {
        const lastAttempt = Number(window.sessionStorage.getItem(CHUNK_RECOVERY_KEY) || "0");
        if (Number.isFinite(lastAttempt) && Date.now() - lastAttempt < CHUNK_RECOVERY_COOLDOWN_MS) {
          return;
        }
        window.sessionStorage.setItem(CHUNK_RECOVERY_KEY, String(Date.now()));
      } catch {
        // Without sessionStorage we cannot guard against reload loops
        return;
      }
      recovering = true;

      const clearCaches =
        "caches" in window
          ? window.caches
              .keys()
              .then((names) =>
                Promise.all(
                  names
                    .filter((name) => name.startsWith("nodeshell-static-"))
                    .map((name) => window.caches.delete(name)),
                ),
              )
              .catch(() => undefined)
          : Promise.resolve();

      void clearCaches.finally(() => {
        window.location.reload();
      });
    };

    const onError = (event: Event) => {
      const target = event.target;
      if (target instanceof HTMLScriptElement && target.src.includes("/_next/static/")) {
        triggerChunkRecovery();
        return;
      }
      if (target instanceof HTMLLinkElement && target.href.includes("/_next/static/")) {
        triggerChunkRecovery();
        return;
      }
      if (event instanceof ErrorEvent) {
        if (isChunkLoadFailure(event.error) || isChunkLoadFailure(event.message)) {
          triggerChunkRecovery();
        }
      }
    };

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (isChunkLoadFailure(event.reason)) {
        triggerChunkRecovery();
      }
    };

    window.addEventListener("error", onError, true);
    window.addEventListener("unhandledrejection", onUnhandledRejection);

    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch((error: unknown) => {
          console.error("Service worker registration failed", error);
        });
    }

    return () => {
      window.removeEventListener("error", onError, true);
      window.removeEventListener("unhandledrejection", onUnhandledRejection);
    };
  }, []);

  return null;
}
