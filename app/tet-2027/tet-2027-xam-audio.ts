// Synthesized Vietnamese temple sound effects for Xin Xăm using Web Audio API
// Zero external asset dependencies; gracefully no-ops when muted or unavailable.

const XAM_SOUND_STORAGE_KEY = "tet2027_xin_xam_sound_enabled_v1";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx.state === "suspended") {
    void sharedAudioCtx.resume().catch(() => {
      // Ignore autoplay resume errors
    });
  }
  return sharedAudioCtx;
}

export function readXamSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(XAM_SOUND_STORAGE_KEY);
    if (raw === "0" || raw === "false") return false;
  } catch {
    // Ignore storage read errors
  }
  return true;
}

export function saveXamSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(XAM_SOUND_STORAGE_KEY, enabled ? "1" : "0");
  } catch {
    // Ignore storage write errors
  }
}

function triggerWoodClick(
  ctx: AudioContext,
  when: number,
  freq: number,
  gainPeak: number,
  duration = 0.045,
): void {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, when);
  osc.frequency.exponentialRampToValueAtTime(Math.max(180, freq * 0.58), when + duration);

  filter.type = "bandpass";
  filter.frequency.setValueAtTime(freq * 1.15, when);
  filter.Q.setValueAtTime(4.2, when);

  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.linearRampToValueAtTime(gainPeak, when + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(when);
  osc.stop(when + duration + 0.01);
}

/**
 * Plays a realistic bamboo fortune-stick tube rattling sequence (~1.15s).
 */
export function playBambooShakeSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + 0.02;
  // 4 organic shake cycles with dense bamboo stick clacks
  const hits: Array<[number, number, number]> = [
    [0.0, 760, 0.14],
    [0.055, 1080, 0.11],
    [0.105, 890, 0.15],
    [0.16, 1240, 0.1],
    [0.24, 720, 0.16],
    [0.295, 1150, 0.12],
    [0.34, 930, 0.15],
    [0.395, 1320, 0.09],
    [0.49, 780, 0.17],
    [0.545, 1020, 0.13],
    [0.595, 1280, 0.11],
    [0.65, 850, 0.16],
    [0.74, 740, 0.15],
    [0.8, 1190, 0.12],
    [0.855, 960, 0.14],
    [0.92, 1360, 0.1],
    // Final single stick sliding & dropping out
    [1.06, 620, 0.22],
    [1.14, 910, 0.14],
  ];

  for (const [offset, freq, vol] of hits) {
    const jitter = (Math.random() - 0.5) * 35;
    triggerWoodClick(ctx, now + offset, freq + jitter, vol, 0.048);
  }
}

/**
 * Plays two wooden crescent Keo blocks tossing and bouncing on temple stone.
 */
export function playKeoTossSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + 0.03;
  // Two wooden blocks hitting stone floor with decaying bounces
  const bounces: Array<[number, number, number, number]> = [
    [0.08, 520, 0.24, 0.06],
    [0.13, 640, 0.22, 0.055],
    [0.26, 560, 0.16, 0.05],
    [0.33, 680, 0.14, 0.045],
    [0.43, 590, 0.09, 0.04],
    [0.51, 710, 0.07, 0.035],
    [0.6, 615, 0.045, 0.03],
  ];

  for (const [offset, freq, vol, dur] of bounces) {
    triggerWoodClick(ctx, now + offset, freq, vol, dur);
  }
}

/**
 * Plays a warm Vietnamese temple bronze bell / khánh chime.
 */
export function playTempleBellSfx(enabled: boolean, isSupreme = false): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + 0.02;
  const master = ctx.createGain();
  master.gain.setValueAtTime(isSupreme ? 0.18 : 0.12, now);
  master.connect(ctx.destination);

  const partials: Array<[number, number, number]> = isSupreme
    ? [
        [293.66, 0.9, 2.4], // D4 warm bronze fundamental
        [587.33, 0.48, 1.9], // D5 octave shimmer
        [880.0, 0.26, 1.4], // A5 fifth
        [1174.66, 0.15, 1.0], // D6 crystalline overtone
      ]
    : [
        [329.63, 0.85, 1.8], // E4 gentle khánh
        [659.25, 0.4, 1.3],
        [987.77, 0.18, 0.9],
      ];

  for (const [freq, amp, decay] of partials) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(amp, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    osc.connect(g);
    g.connect(master);

    osc.start(now);
    osc.stop(now + decay + 0.05);
  }
}
