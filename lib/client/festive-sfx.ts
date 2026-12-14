"use client";

type AudioCtxCtor = typeof AudioContext;

let sharedCtx: AudioContext | null = null;

function getSfxContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (sharedCtx && sharedCtx.state !== "closed") {
    if (sharedCtx.state === "suspended") {
      void sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  }
  const win = window as Window &
    typeof globalThis & { webkitAudioContext?: AudioCtxCtor };
  const Ctor = win.AudioContext ?? win.webkitAudioContext;
  if (!Ctor) return null;
  try {
    sharedCtx = new Ctor();
    if (sharedCtx.state === "suspended") {
      void sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

function scheduleBellNote(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  gainPeak: number,
): void {
  const oscMain = ctx.createOscillator();
  oscMain.type = "sine";
  oscMain.frequency.setValueAtTime(freq, startTime);

  const oscShimmer = ctx.createOscillator();
  oscShimmer.type = "triangle";
  oscShimmer.frequency.setValueAtTime(freq * 2.01, startTime);

  const envMain = ctx.createGain();
  envMain.gain.setValueAtTime(0.0001, startTime);
  envMain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.01);
  envMain.gain.exponentialRampToValueAtTime(0.0004, startTime + duration);

  const envShimmer = ctx.createGain();
  envShimmer.gain.setValueAtTime(0.0001, startTime);
  envShimmer.gain.linearRampToValueAtTime(gainPeak * 0.32, startTime + 0.008);
  envShimmer.gain.exponentialRampToValueAtTime(0.0003, startTime + duration * 0.55);

  oscMain.connect(envMain);
  oscShimmer.connect(envShimmer);
  envMain.connect(ctx.destination);
  envShimmer.connect(ctx.destination);

  oscMain.start(startTime);
  oscShimmer.start(startTime);
  oscMain.stop(startTime + duration + 0.04);
  oscShimmer.stop(startTime + duration + 0.04);
}

/**
 * Delicate Christmas sleigh-bell sparkle when clicking a Christmas tree.
 */
export function playFestiveBell(volume: number): void {
  const level = Math.min(1, Math.max(0, volume));
  if (level <= 0.01) return;
  const ctx = getSfxContext();
  if (!ctx) return;
  const now = ctx.currentTime + 0.01;
  const peak = Math.min(0.18, 0.05 + level * 0.14);
  scheduleBellNote(ctx, 1318.5, now, 0.42, peak); // E6
  scheduleBellNote(ctx, 1760.0, now + 0.075, 0.52, peak * 0.85); // A6
}

/**
 * Warm 3-note celesta chime when clicking Santa's sleigh to drop a gift.
 */
export function playFestiveGiftChime(volume: number): void {
  const level = Math.min(1, Math.max(0, volume));
  if (level <= 0.01) return;
  const ctx = getSfxContext();
  if (!ctx) return;
  const now = ctx.currentTime + 0.01;
  const peak = Math.min(0.2, 0.06 + level * 0.15);
  scheduleBellNote(ctx, 1046.5, now, 0.45, peak * 0.9); // C6
  scheduleBellNote(ctx, 1318.5, now + 0.08, 0.48, peak); // E6
  scheduleBellNote(ctx, 1568.0, now + 0.16, 0.65, peak * 0.95); // G6
}

/**
 * Bright festive pentatonic chime for Lunar New Year Mai/Dao trees & Li Xi.
 */
export function playNewYearChime(volume: number): void {
  const level = Math.min(1, Math.max(0, volume));
  if (level <= 0.01) return;
  const ctx = getSfxContext();
  if (!ctx) return;
  const now = ctx.currentTime + 0.01;
  const peak = Math.min(0.2, 0.06 + level * 0.15);
  scheduleBellNote(ctx, 784.0, now, 0.45, peak * 0.82); // G5
  scheduleBellNote(ctx, 880.0, now + 0.07, 0.45, peak * 0.88); // A5
  scheduleBellNote(ctx, 1046.5, now + 0.14, 0.52, peak); // C6
  scheduleBellNote(ctx, 1318.5, now + 0.22, 0.68, peak * 0.92); // E6
}
