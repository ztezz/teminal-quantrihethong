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

let cachedNoiseBuffer: AudioBuffer | null = null;

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 1.2);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  cachedNoiseBuffer = buffer;
  return buffer;
}

function scheduleFireworkBoom(
  ctx: AudioContext,
  startTime: number,
  gainPeak: number,
  isFinale = false,
): void {
  // Low-frequency thump
  const sub = ctx.createOscillator();
  sub.type = "sine";
  sub.frequency.setValueAtTime(isFinale ? 115 : 135, startTime);
  sub.frequency.exponentialRampToValueAtTime(34, startTime + (isFinale ? 0.45 : 0.28));

  const subEnv = ctx.createGain();
  subEnv.gain.setValueAtTime(0.0001, startTime);
  subEnv.gain.linearRampToValueAtTime(gainPeak * (isFinale ? 1.1 : 0.85), startTime + 0.012);
  subEnv.gain.exponentialRampToValueAtTime(0.0005, startTime + (isFinale ? 0.5 : 0.32));

  sub.connect(subEnv);
  subEnv.connect(ctx.destination);
  sub.start(startTime);
  sub.stop(startTime + (isFinale ? 0.54 : 0.36));

  // Filtered noise burst for explosion + crackle tail
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(isFinale ? 900 : 1200, startTime);
  filter.frequency.exponentialRampToValueAtTime(320, startTime + (isFinale ? 0.85 : 0.55));
  filter.Q.setValueAtTime(0.85, startTime);

  const noiseEnv = ctx.createGain();
  noiseEnv.gain.setValueAtTime(0.0001, startTime);
  noiseEnv.gain.linearRampToValueAtTime(gainPeak * (isFinale ? 0.95 : 0.72), startTime + 0.015);
  noiseEnv.gain.exponentialRampToValueAtTime(0.0004, startTime + (isFinale ? 0.95 : 0.62));

  noise.connect(filter);
  filter.connect(noiseEnv);
  noiseEnv.connect(ctx.destination);
  noise.start(startTime);
  noise.stop(startTime + (isFinale ? 1.0 : 0.66));
}

const GRAND_FIREWORKS_AUDIO_SRC = "/festive/tet/tieng_phao_hoa.mp3";
const activeFireworksAudios = new Set<HTMLAudioElement>();

function playSynthesizedGrandFireworksFallback(level: number): void {
  const ctx = getSfxContext();
  if (!ctx) return;

  playNewYearChime(level);

  const now = ctx.currentTime + 0.04;
  const peak = Math.min(0.22, 0.05 + level * 0.16);

  scheduleFireworkBoom(ctx, now, peak * 0.9, false);
  scheduleFireworkBoom(ctx, now + 0.16, peak * 0.75, false);

  const offsets = [0.95, 1.45, 2.05, 2.65, 3.3, 3.9, 4.55, 5.15];
  for (let i = 0; i < offsets.length; i += 1) {
    scheduleFireworkBoom(ctx, now + offsets[i], peak * (0.65 + (i % 3) * 0.12), false);
  }

  scheduleFireworkBoom(ctx, now + 5.95, peak * 0.95, true);
  scheduleFireworkBoom(ctx, now + 6.3, peak * 1.0, true);
  scheduleFireworkBoom(ctx, now + 6.75, peak * 1.12, true);
}

/**
 * Plays the real celebratory fireworks MP3 audio (`/festive/tet/tieng_phao_hoa.mp3`)
 * for the grand full-page Tet fireworks spectacle, falling back to synthesized
 * Web Audio booms only if the audio file cannot be played.
 */
export function playGrandFireworksSfx(volume: number): void {
  const level = Math.min(1, Math.max(0, volume));
  if (level <= 0.01) return;

  if (typeof window === "undefined" || typeof Audio === "undefined") {
    playSynthesizedGrandFireworksFallback(level);
    return;
  }

  try {
    // Allow up to 2 overlapping plays if user rapidly chains fireworks, stop oldest beyond that
    if (activeFireworksAudios.size >= 2) {
      const oldest = activeFireworksAudios.values().next().value;
      if (oldest) {
        oldest.pause();
        oldest.currentTime = 0;
        activeFireworksAudios.delete(oldest);
      }
    }

    const audio = new Audio(GRAND_FIREWORKS_AUDIO_SRC);
    audio.preload = "auto";
    audio.volume = Math.min(1, Math.max(0.05, level * 1.15));

    const cleanup = () => {
      activeFireworksAudios.delete(audio);
    };
    audio.addEventListener("ended", cleanup, { once: true });
    audio.addEventListener("error", cleanup, { once: true });

    activeFireworksAudios.add(audio);
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        cleanup();
        playSynthesizedGrandFireworksFallback(level);
      });
    }
  } catch {
    playSynthesizedGrandFireworksFallback(level);
  }
}
