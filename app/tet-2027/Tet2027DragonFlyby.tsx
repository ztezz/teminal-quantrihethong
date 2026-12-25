"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { Tet2027Theme } from "./Tet2027SceneBackdrop";
import styles from "./tet-2027.module.css";

interface Tet2027DragonFlybyProps {
  theme: Tet2027Theme;
  animated: boolean;
  triggerToken?: number;
  onActiveChange?: (active: boolean) => void;
}

interface DragonAppearance {
  id: number;
  src: string;
  side: "right" | "left";
  topVh: number;
}

const DRAGON_ASSET_URL = "/festive/tet/v2/dragon-2027-animated.webp?v=5";
/** 160 frames * 62ms = 9,920ms + transparent tail frame + safety margin */
const DRAGON_DURATION_MS = 10_150;
/** Initial delay after page open so the dragon appears soon without cluttering initial load */
const FIRST_APPEARANCE_DELAY_MS = 4_500;
/** Calm random cooldown between subsequent appearances (ms) */
const MIN_COOLDOWN_MS = 28_000;
const MAX_COOLDOWN_MS = 46_000;

function randomBetween(min: number, max: number): number {
  return Math.floor(min + Math.random() * (max - min + 1));
}

export function Tet2027DragonFlyby({
  theme,
  animated,
  triggerToken = 0,
  onActiveChange,
}: Tet2027DragonFlybyProps) {
  const [appearance, setAppearance] = useState<DragonAppearance | null>(null);
  const blobRef = useRef<Blob | null>(null);
  const activeUrlRef = useRef<string | null>(null);
  const appearanceCountRef = useRef(0);
  const onActiveChangeRef = useRef(onActiveChange);
  const manualTriggerRef = useRef<(() => void) | null>(null);
  const lastTriggerTokenRef = useRef(triggerToken);

  useEffect(() => {
    onActiveChangeRef.current = onActiveChange;
  }, [onActiveChange]);

  useEffect(() => {
    onActiveChangeRef.current?.(Boolean(appearance));
  }, [appearance]);

  useEffect(() => {
    let cancelled = false;
    let scheduleTimer: number | null = null;
    let hideTimer: number | null = null;
    let waitingForVisible = false;

    const revokeActiveUrl = () => {
      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current);
        activeUrlRef.current = null;
      }
    };

    const clearTimers = () => {
      if (scheduleTimer !== null) {
        window.clearTimeout(scheduleTimer);
        scheduleTimer = null;
      }
      if (hideTimer !== null) {
        window.clearTimeout(hideTimer);
        hideTimer = null;
      }
    };

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const autoScheduleEnabled = animated && !prefersReducedMotion;

    const ensureBlob = async (): Promise<Blob | null> => {
      if (blobRef.current) return blobRef.current;
      try {
        const res = await fetch(DRAGON_ASSET_URL, { cache: "force-cache" });
        if (!res.ok) return null;
        const blob = await res.blob();
        if (!cancelled) {
          blobRef.current = blob;
        }
        return blob;
      } catch {
        return null;
      }
    };

    const scheduleNext = (delayMs: number) => {
      if (cancelled || !autoScheduleEnabled) return;
      if (scheduleTimer !== null) {
        window.clearTimeout(scheduleTimer);
      }
      scheduleTimer = window.setTimeout(() => {
        scheduleTimer = null;
        void triggerFlyby(false);
      }, delayMs);
    };

    const triggerFlyby = async (isManual: boolean) => {
      if (cancelled) return;
      if (!isManual && document.hidden) {
        waitingForVisible = true;
        return;
      }

      clearTimers();

      const blob = await ensureBlob();
      if (cancelled || !blob) return;

      revokeActiveUrl();
      const objectUrl = URL.createObjectURL(blob);
      activeUrlRef.current = objectUrl;

      appearanceCountRef.current += 1;
      const count = appearanceCountRef.current;
      // First pass enters naturally from the right edge; subsequent passes alternate/vary
      const side: "right" | "left" =
        count === 1 ? "right" : count % 2 === 0 ? "left" : Math.random() < 0.5 ? "right" : "left";
      const topVh = count === 1 ? 5 : randomBetween(2, 11);

      setAppearance({
        id: count,
        src: objectUrl,
        side,
        topVh,
      });

      hideTimer = window.setTimeout(() => {
        hideTimer = null;
        if (cancelled) return;
        setAppearance(null);
        revokeActiveUrl();
        if (autoScheduleEnabled) {
          scheduleNext(randomBetween(MIN_COOLDOWN_MS, MAX_COOLDOWN_MS));
        }
      }, DRAGON_DURATION_MS);
    };

    manualTriggerRef.current = () => {
      void triggerFlyby(true);
    };

    const handleVisibilityChange = () => {
      if (!document.hidden && waitingForVisible && !cancelled && autoScheduleEnabled) {
        waitingForVisible = false;
        scheduleNext(1_200);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    if (autoScheduleEnabled) {
      // Warm up the cached WebP in background and schedule the first flyby
      void ensureBlob();
      scheduleNext(
        appearanceCountRef.current === 0
          ? FIRST_APPEARANCE_DELAY_MS
          : randomBetween(MIN_COOLDOWN_MS, MAX_COOLDOWN_MS)
      );
    } else {
      revokeActiveUrl();
      setAppearance(null);
    }

    return () => {
      cancelled = true;
      manualTriggerRef.current = null;
      clearTimers();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      revokeActiveUrl();
      setAppearance(null);
    };
  }, [animated]);

  useEffect(() => {
    if (triggerToken > lastTriggerTokenRef.current) {
      lastTriggerTokenRef.current = triggerToken;
      manualTriggerRef.current?.();
    }
  }, [triggerToken]);

  if (!appearance) return null;

  return (
    <div
      key={appearance.id}
      className={`${styles.dragonFlybyLayer} ${
        theme === "blue" ? styles.dragonFlybyBlue : styles.dragonFlybyRed
      } ${appearance.side === "left" ? styles.dragonFlybyLeft : styles.dragonFlybyRight}`}
      style={{ "--dragon-top": `${appearance.topVh}vh` } as CSSProperties}
      aria-hidden="true"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={appearance.src}
        alt=""
        draggable={false}
        decoding="async"
        className={styles.dragonFlybyImg}
      />
    </div>
  );
}
