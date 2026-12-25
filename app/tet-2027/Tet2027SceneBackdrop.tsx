"use client";

import type { CSSProperties } from "react";
import { FireworkBurstSvg, SkyLanternSvg } from "./Tet2027Ornaments";
import { Tet2027BlueSilkCanvas } from "./Tet2027BlueSilkCanvas";
import { Tet2027DragonFlyby } from "./Tet2027DragonFlyby";
import { Tet2027RedSilkCanvas } from "./Tet2027RedSilkCanvas";
import styles from "./tet-2027.module.css";

export type Tet2027Theme = "red" | "blue";

interface Tet2027SceneBackdropProps {
  theme: Tet2027Theme;
  animated: boolean;
  dragonTriggerToken?: number;
  onDragonActiveChange?: (active: boolean) => void;
}

const RED_SKY_LANTERNS = [
  { id: "rsl-1", left: "26.5%", top: "14%", width: "clamp(26px, 2.8vw, 44px)", dur: "14s", delay: "-2s", drift: "10px", rise: "-24px", rotate: "-5deg" },
  { id: "rsl-2", left: "70.5%", top: "13.5%", width: "clamp(18px, 1.9vw, 30px)", dur: "16s", delay: "-6s", drift: "-9px", rise: "-22px", rotate: "4deg" },
  { id: "rsl-3", left: "78.2%", top: "30.5%", width: "clamp(30px, 3.4vw, 52px)", dur: "13s", delay: "-4s", drift: "-12px", rise: "-28px", rotate: "6deg" },
  { id: "rsl-4", left: "19.5%", top: "28%", width: "clamp(20px, 2.1vw, 34px)", dur: "15.5s", delay: "-8.5s", drift: "8px", rise: "-20px", rotate: "-4deg" },
  { id: "rsl-5", left: "84%", top: "19%", width: "clamp(16px, 1.6vw, 26px)", dur: "17.5s", delay: "-11s", drift: "-7px", rise: "-18px", rotate: "5deg" },
];

const RED_GOLD_FLAKES = [
  { id: "gf-1", left: "26.5%", top: "48%", size: "13px", dur: "7.5s", delay: "-1.2s", rot: "25deg" },
  { id: "gf-2", left: "73%", top: "52%", size: "12px", dur: "8.4s", delay: "-3.4s", rot: "-22deg" },
  { id: "gf-3", left: "23%", top: "74%", size: "14px", dur: "7.8s", delay: "-4.5s", rot: "-32deg" },
  { id: "gf-4", left: "71%", top: "86%", size: "12px", dur: "8.2s", delay: "-0.8s", rot: "16deg" },
  { id: "gf-5", left: "16%", top: "36%", size: "11px", dur: "9.1s", delay: "-5.2s", rot: "38deg" },
  { id: "gf-6", left: "82%", top: "42%", size: "13px", dur: "7.2s", delay: "-2.6s", rot: "-18deg" },
];

const RED_PETALS = [
  { id: "rp-1", left: "8%", top: "12%", size: "18px", dur: "13.5s", delay: "-0.8s", driftX: "22vw", driftY: "54vh", rot: "215deg" },
  { id: "rp-2", left: "21%", top: "6%", size: "14px", dur: "16.5s", delay: "-4.9s", driftX: "26vw", driftY: "62vh", rot: "-190deg" },
  { id: "rp-3", left: "4%", top: "30%", size: "16px", dur: "15s", delay: "-8.4s", driftX: "24vw", driftY: "48vh", rot: "165deg" },
  { id: "rp-4", left: "72%", top: "10%", size: "15px", dur: "14.8s", delay: "-2.7s", driftX: "-20vw", driftY: "56vh", rot: "-230deg" },
  { id: "rp-5", left: "86%", top: "18%", size: "13px", dur: "17.2s", delay: "-7.2s", driftX: "-24vw", driftY: "52vh", rot: "195deg" },
  { id: "rp-6", left: "62%", top: "8%", size: "12px", dur: "18.4s", delay: "-11.5s", driftX: "-16vw", driftY: "58vh", rot: "-175deg" },
  { id: "rp-7", left: "15%", top: "44%", size: "15px", dur: "13s", delay: "-3.8s", driftX: "22vw", driftY: "44vh", rot: "220deg" },
  { id: "rp-8", left: "80%", top: "38%", size: "14px", dur: "15.8s", delay: "-9.6s", driftX: "-18vw", driftY: "46vh", rot: "180deg" },
];

const BLUE_STARS = [
  { id: "bs-1", left: "22%", top: "9%", size: "4px", dur: "3.6s", delay: "-0.5s", glint: true },
  { id: "bs-2", left: "34%", top: "18%", size: "3px", dur: "4.4s", delay: "-1.8s", glint: false },
  { id: "bs-3", left: "66%", top: "15%", size: "4px", dur: "3.9s", delay: "-2.6s", glint: true },
  { id: "bs-4", left: "74%", top: "8%", size: "3px", dur: "4.8s", delay: "-1.1s", glint: false },
  { id: "bs-5", left: "18%", top: "33%", size: "3px", dur: "5.2s", delay: "-3.0s", glint: false },
  { id: "bs-6", left: "79%", top: "35%", size: "4px", dur: "4.1s", delay: "-0.9s", glint: true },
  { id: "bs-7", left: "61%", top: "30%", size: "3px", dur: "4.6s", delay: "-2.2s", glint: false },
  { id: "bs-8", left: "39%", top: "7%", size: "3px", dur: "3.8s", delay: "-1.5s", glint: false },
  { id: "bs-9", left: "51%", top: "11%", size: "3.5px", dur: "4.3s", delay: "-2.1s", glint: true },
  { id: "bs-10", left: "28%", top: "27%", size: "2.5px", dur: "5.0s", delay: "-0.4s", glint: false },
  { id: "bs-11", left: "70%", top: "24%", size: "3px", dur: "3.7s", delay: "-3.2s", glint: false },
  { id: "bs-12", left: "13%", top: "21%", size: "3.5px", dur: "4.9s", delay: "-1.9s", glint: false },
  { id: "bs-13", left: "46%", top: "22%", size: "2.5px", dur: "4.2s", delay: "-2.8s", glint: false },
  { id: "bs-14", left: "86%", top: "29%", size: "3px", dur: "3.5s", delay: "-1.3s", glint: true },
];

const BLUE_PETALS = [
  { id: "bp-1", left: "10%", top: "14%", size: "18px", dur: "14s", delay: "-1s", driftX: "22vw", driftY: "52vh", rot: "210deg" },
  { id: "bp-2", left: "18%", top: "8%", size: "14px", dur: "17s", delay: "-5.5s", driftX: "28vw", driftY: "60vh", rot: "-185deg" },
  { id: "bp-3", left: "6%", top: "26%", size: "16px", dur: "15.5s", delay: "-9s", driftX: "24vw", driftY: "46vh", rot: "160deg" },
  { id: "bp-4", left: "26%", top: "12%", size: "13px", dur: "18.5s", delay: "-3.2s", driftX: "20vw", driftY: "56vh", rot: "-240deg" },
  { id: "bp-5", left: "68%", top: "16%", size: "14px", dur: "16.5s", delay: "-7.8s", driftX: "16vw", driftY: "48vh", rot: "190deg" },
  { id: "bp-6", left: "54%", top: "10%", size: "12px", dur: "19s", delay: "-12s", driftX: "18vw", driftY: "54vh", rot: "-170deg" },
  { id: "bp-7", left: "14%", top: "38%", size: "15px", dur: "13.5s", delay: "-4.4s", driftX: "26vw", driftY: "42vh", rot: "225deg" },
];

const BLUE_FIREWORKS = [
  {
    id: "bfw-1",
    src: "/festive/tet/v2/blue-firework-gold.webp?v=2",
    left: "17%",
    top: "6%",
    width: "clamp(135px, 15.5vw, 250px)",
    dur: "8.8s",
    delay: "-1.6s",
    opacity: "0.92",
    tone: "gold",
  },
  {
    id: "bfw-2",
    src: "/festive/tet/v2/blue-firework-sapphire.webp?v=2",
    left: "61%",
    top: "10%",
    width: "clamp(128px, 14.5vw, 232px)",
    dur: "10.2s",
    delay: "-5.4s",
    opacity: "0.9",
    tone: "sapphire",
  },
  {
    id: "bfw-3",
    src: "/festive/tet/v2/blue-firework-sapphire.webp?v=2",
    left: "35%",
    top: "3%",
    width: "clamp(92px, 10.5vw, 170px)",
    dur: "11.4s",
    delay: "-8.2s",
    opacity: "0.72",
    tone: "sapphire",
  },
  {
    id: "bfw-4",
    src: "/festive/tet/v2/blue-firework-gold.webp?v=2",
    left: "77%",
    top: "23%",
    width: "clamp(102px, 11.5vw, 186px)",
    dur: "9.6s",
    delay: "-3.8s",
    opacity: "0.84",
    tone: "gold",
  },
];

const BLUE_SKY_LANTERNS_FAR = [
  {
    id: "bsl-f1",
    src: "/festive/tet/v2/blue-sky-lantern-gold.webp?v=2",
    left: "21%",
    top: "44%",
    width: "clamp(20px, 2.1vw, 34px)",
    dur: "24s",
    delay: "-3s",
    driftX: "22px",
    riseY: "-36vh",
    swayDur: "6.4s",
    swayDeg: "4.5deg",
    opacity: "0.78",
  },
  {
    id: "bsl-f2",
    src: "/festive/tet/v2/blue-sky-lantern-amber.webp?v=2",
    left: "33%",
    top: "40%",
    width: "clamp(17px, 1.7vw, 28px)",
    dur: "27s",
    delay: "-12s",
    driftX: "-18px",
    riseY: "-38vh",
    swayDur: "7.2s",
    swayDeg: "-4deg",
    opacity: "0.7",
  },
  {
    id: "bsl-f3",
    src: "/festive/tet/v2/blue-sky-lantern-gold.webp?v=2",
    left: "65%",
    top: "46%",
    width: "clamp(19px, 2vw, 32px)",
    dur: "25s",
    delay: "-7.5s",
    driftX: "-20px",
    riseY: "-36vh",
    swayDur: "6.8s",
    swayDeg: "4.2deg",
    opacity: "0.76",
  },
  {
    id: "bsl-f4",
    src: "/festive/tet/v2/blue-sky-lantern-amber.webp?v=2",
    left: "75%",
    top: "43%",
    width: "clamp(22px, 2.3vw, 36px)",
    dur: "22s",
    delay: "-16.5s",
    driftX: "16px",
    riseY: "-34vh",
    swayDur: "6s",
    swayDeg: "-5deg",
    opacity: "0.82",
  },
  {
    id: "bsl-f5",
    src: "/festive/tet/v2/blue-sky-lantern-gold.webp?v=2",
    left: "52%",
    top: "42%",
    width: "clamp(15px, 1.5vw, 24px)",
    dur: "29s",
    delay: "-20s",
    driftX: "14px",
    riseY: "-38vh",
    swayDur: "7.6s",
    swayDeg: "3.5deg",
    opacity: "0.64",
  },
];

const BLUE_SKY_LANTERNS_NEAR = [
  {
    id: "bsl-n1",
    src: "/festive/tet/v2/blue-sky-lantern-amber.webp?v=2",
    left: "14%",
    top: "50%",
    width: "clamp(32px, 3.4vw, 56px)",
    dur: "19s",
    delay: "-4.5s",
    driftX: "28px",
    riseY: "-44vh",
    swayDur: "5.4s",
    swayDeg: "5.5deg",
    opacity: "0.95",
  },
  {
    id: "bsl-n2",
    src: "/festive/tet/v2/blue-sky-lantern-gold.webp?v=2",
    left: "27%",
    top: "47%",
    width: "clamp(26px, 2.8vw, 46px)",
    dur: "21s",
    delay: "-13.2s",
    driftX: "-24px",
    riseY: "-42vh",
    swayDur: "5.8s",
    swayDeg: "-4.8deg",
    opacity: "0.9",
  },
  {
    id: "bsl-n3",
    src: "/festive/tet/v2/blue-sky-lantern-gold.webp?v=2",
    left: "71%",
    top: "52%",
    width: "clamp(34px, 3.6vw, 58px)",
    dur: "18.5s",
    delay: "-9.4s",
    driftX: "-26px",
    riseY: "-44vh",
    swayDur: "5.2s",
    swayDeg: "5.2deg",
    opacity: "0.94",
  },
  {
    id: "bsl-n4",
    src: "/festive/tet/v2/blue-sky-lantern-amber.webp?v=2",
    left: "84%",
    top: "48%",
    width: "clamp(28px, 3vw, 48px)",
    dur: "20.5s",
    delay: "-1.8s",
    driftX: "-22px",
    riseY: "-40vh",
    swayDur: "5.6s",
    swayDeg: "-5.4deg",
    opacity: "0.92",
  },
];

const BLUE_LAC_BIRDS = [
  {
    id: "blb-1",
    src: "/festive/tet/v2/blue-lac-bird-1.webp",
    top: "15%",
    width: "clamp(64px, 7vw, 114px)",
    dur: "28s",
    delay: "-6s",
    bobDur: "3.8s",
    bobY: "-12px",
    opacity: "0.9",
  },
  {
    id: "blb-2",
    src: "/festive/tet/v2/blue-lac-bird-2.webp",
    top: "10.5%",
    width: "clamp(50px, 5.4vw, 88px)",
    dur: "30s",
    delay: "-9.4s",
    bobDur: "4.2s",
    bobY: "-10px",
    opacity: "0.8",
  },
  {
    id: "blb-3",
    src: "/festive/tet/v2/blue-lac-bird-2.webp",
    top: "21.5%",
    width: "clamp(54px, 5.8vw, 94px)",
    dur: "29s",
    delay: "-8.1s",
    bobDur: "4s",
    bobY: "-11px",
    opacity: "0.84",
  },
  {
    id: "blb-4",
    src: "/festive/tet/v2/blue-lac-bird-1.webp",
    top: "17.5%",
    width: "clamp(38px, 4.1vw, 66px)",
    dur: "34s",
    delay: "-14.5s",
    bobDur: "4.6s",
    bobY: "-8px",
    opacity: "0.64",
  },
  {
    id: "blb-5",
    src: "/festive/tet/v2/blue-lac-bird-2.webp",
    top: "26.5%",
    width: "clamp(42px, 4.5vw, 72px)",
    dur: "32s",
    delay: "-20.5s",
    bobDur: "4.4s",
    bobY: "-9px",
    opacity: "0.7",
  },
];

export function Tet2027SceneBackdrop({
  theme,
  animated,
  dragonTriggerToken,
  onDragonActiveChange,
}: Tet2027SceneBackdropProps) {
  return (
    <div
      className={`${styles.sceneBackdrop} ${animated ? "" : styles.scenePaused}`}
      aria-hidden="true"
    >
      {/* ====================================================================
          THEME 1: IMPERIAL CRIMSON BROCADE & SEPARATED SILK LAYERS (mau_do_v2.png)
          ==================================================================== */}
      <div
        className={`${styles.themeLayer} ${
          theme === "red" ? styles.themeLayerVisible : styles.themeLayerHidden
        }`}
      >
        {/* 1. Clean separated crimson brocade & gold-outlined clouds backdrop */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/red-v2-bg-clean.webp"
          alt=""
          fetchPriority={theme === "red" ? "high" : "low"}
          draggable={false}
          className={styles.redLandscapeImg}
        />

        {/* 2. Warm breathing golden central aura, sweeping silk sheen & drifting mist */}
        <div className={styles.redAmbientGlow} />
        <div className={styles.redSilkSheen} />
        <div className={styles.redMistA} />
        <div className={styles.redMistB} />

        {/* 3. Separated 3 flowing red-gold silk ribbons warped at 60fps + gold dust motes */}
        <Tet2027RedSilkCanvas
          active={theme === "red"}
          animated={animated}
          className={styles.redSilkCanvas}
        />

        {/* 4. Separated drifting cream-gold auspicious clouds */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/red-v2-cloud-left.webp"
          alt=""
          draggable={false}
          className={`${styles.redV2Cloud} ${styles.redV2CloudLeft}`}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/red-v2-cloud-right-top.webp"
          alt=""
          draggable={false}
          className={`${styles.redV2Cloud} ${styles.redV2CloudRightTop}`}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/red-v2-cloud-right-bottom.webp"
          alt=""
          draggable={false}
          className={`${styles.redV2Cloud} ${styles.redV2CloudRightBottom}`}
        />

        {/* 5. Blooming golden starburst fireworks aligned to mau_do_v2.png */}
        <FireworkBurstSvg className={`${styles.ambientFirework} ${styles.fwRedV2Left}`} />
        <FireworkBurstSvg className={`${styles.ambientFirework} ${styles.fwRedV2Right}`} />

        {/* 6. Independently floating glowing paper sky lanterns */}
        {RED_SKY_LANTERNS.map((sl) => (
          <div
            key={sl.id}
            className={styles.floatingSkyLantern}
            style={
              {
                left: sl.left,
                top: sl.top,
                width: sl.width,
                "--sl-dur": sl.dur,
                "--sl-delay": sl.delay,
                "--sl-drift": sl.drift,
                "--sl-rise": sl.rise,
                "--sl-rot": sl.rotate,
              } as CSSProperties
            }
          >
            <span className={styles.skyLanternAura} />
            <SkyLanternSvg className={styles.skyLanternSvg} />
          </div>
        ))}

        {/* 7. Separated 3 glowing round red lanterns swinging independently like pendulums */}
        <div
          className={`${styles.redV2LanternSlot} ${styles.redV2LanternLeftLarge}`}
          style={{ "--sway-deg": "4.2deg", "--sway-dur": "4.8s", "--sway-delay": "-0.4s" } as CSSProperties}
        >
          <span className={styles.redV2LanternHalo} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/red-v2-lantern.webp"
            alt=""
            draggable={false}
            className={styles.redV2LanternImg}
          />
        </div>
        <div
          className={`${styles.redV2LanternSlot} ${styles.redV2LanternLeftSmall}`}
          style={{ "--sway-deg": "5.1deg", "--sway-dur": "4.1s", "--sway-delay": "-1.8s" } as CSSProperties}
        >
          <span className={styles.redV2LanternHalo} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/red-v2-lantern.webp"
            alt=""
            draggable={false}
            className={styles.redV2LanternImg}
          />
        </div>
        <div
          className={`${styles.redV2LanternSlot} ${styles.redV2LanternRightSlot}`}
          style={{ "--sway-deg": "4.6deg", "--sway-dur": "4.5s", "--sway-delay": "-1.1s" } as CSSProperties}
        >
          <span className={styles.redV2LanternHalo} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/red-v2-lantern.webp"
            alt=""
            draggable={false}
            className={styles.redV2LanternImg}
          />
        </div>

        {/* 7b. Swaying Lucky Red Envelopes (Bao Lì Xì) tied onto the Hoa Đào & Hoa Mai branches */}
        <div
          className={`${styles.redV2EnvelopeSlot} ${styles.redV2EnvLeftMid}`}
          style={{ "--sway-deg": "5.4deg", "--sway-dur": "4.3s", "--sway-delay": "-0.9s" } as CSSProperties}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/hai-loc-envelope.webp"
            alt=""
            draggable={false}
            className={styles.branchEnvelopeImg}
          />
        </div>
        <div
          className={`${styles.redV2EnvelopeSlot} ${styles.redV2EnvLeftTip}`}
          style={{ "--sway-deg": "6.2deg", "--sway-dur": "3.9s", "--sway-delay": "-2.1s" } as CSSProperties}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/hai-loc-envelope.webp"
            alt=""
            draggable={false}
            className={styles.branchEnvelopeImg}
          />
        </div>
        <div
          className={`${styles.redV2EnvelopeSlot} ${styles.redV2EnvLeftLow}`}
          style={{ "--sway-deg": "4.8deg", "--sway-dur": "4.7s", "--sway-delay": "-1.4s" } as CSSProperties}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/hai-loc-envelope.webp"
            alt=""
            draggable={false}
            className={styles.branchEnvelopeImg}
          />
        </div>
        <div
          className={`${styles.redV2EnvelopeSlot} ${styles.redV2EnvRightMid}`}
          style={{ "--sway-deg": "5.6deg", "--sway-dur": "4.4s", "--sway-delay": "-0.5s" } as CSSProperties}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/hai-loc-envelope.webp"
            alt=""
            draggable={false}
            className={styles.branchEnvelopeImg}
          />
        </div>
        <div
          className={`${styles.redV2EnvelopeSlot} ${styles.redV2EnvRightTip}`}
          style={{ "--sway-deg": "6.4deg", "--sway-dur": "3.8s", "--sway-delay": "-2.6s" } as CSSProperties}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/hai-loc-envelope.webp"
            alt=""
            draggable={false}
            className={styles.branchEnvelopeImg}
          />
        </div>
        <div
          className={`${styles.redV2EnvelopeSlot} ${styles.redV2EnvRightEdge}`}
          style={{ "--sway-deg": "5.0deg", "--sway-dur": "4.6s", "--sway-delay": "-1.7s" } as CSSProperties}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/hai-loc-envelope.webp"
            alt=""
            draggable={false}
            className={styles.branchEnvelopeImg}
          />
        </div>

        {/* 8. Separated swaying corner blossom branches (hoa đào left, hoa mai right) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/red-v2-peach-branch.webp"
          alt=""
          fetchPriority={theme === "red" ? "high" : "low"}
          draggable={false}
          className={`${styles.redV2Branch} ${styles.redV2PeachBranch}`}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/red-v2-apricot-branch.webp"
          alt=""
          fetchPriority={theme === "red" ? "high" : "low"}
          draggable={false}
          className={`${styles.redV2Branch} ${styles.redV2ApricotBranch}`}
        />

        {/* 9. Separated bottom corner Tet ornaments (bánh chưng + lì xì & thỏi vàng) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/red-v2-bottom-left.webp"
          alt=""
          draggable={false}
          className={`${styles.redV2BottomOrnament} ${styles.redV2BottomLeft}`}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/red-v2-bottom-right.webp"
          alt=""
          draggable={false}
          className={`${styles.redV2BottomOrnament} ${styles.redV2BottomRight}`}
        />

        {/* 10. Drifting 3D golden petals & shimmering gold-leaf flakes */}
        {RED_PETALS.map((petal) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={petal.id}
            src="/festive/tet/v2/blue-petal-gold.webp"
            alt=""
            draggable={false}
            className={styles.redPetal}
            style={
              {
                left: petal.left,
                top: petal.top,
                width: petal.size,
                "--petal-dur": petal.dur,
                "--petal-delay": petal.delay,
                "--petal-dx": petal.driftX,
                "--petal-dy": petal.driftY,
                "--petal-rot": petal.rot,
              } as CSSProperties
            }
          />
        ))}
        {RED_GOLD_FLAKES.map((flake) => (
          <span
            key={flake.id}
            className={styles.goldFlake}
            style={
              {
                left: flake.left,
                top: flake.top,
                width: flake.size,
                height: `calc(${flake.size} * 0.62)`,
                "--flake-dur": flake.dur,
                "--flake-delay": flake.delay,
                "--flake-rot": flake.rot,
              } as CSSProperties
            }
          />
        ))}
      </div>

      {/* ====================================================================
          THEME 2: MIDNIGHT SAPPHIRE & MOONLIT GOLD (MẪU XANH — mau_xanh.png)
          ==================================================================== */}
      <div
        className={`${styles.themeLayer} ${
          theme === "blue" ? styles.themeLayerVisible : styles.themeLayerHidden
        }`}
      >
        {/* 1. Layer 1: Infinitely crisp midnight sapphire night sky gradient */}
        <div className={styles.blueSkyBase} />

        {/* 2. Twinkling celestial starfield & occasional golden shooting stars */}
        {BLUE_STARS.map((star) => (
          <span
            key={star.id}
            className={`${styles.blueStar} ${star.glint ? styles.blueStarGlint : ""}`}
            style={
              {
                left: star.left,
                top: star.top,
                width: star.size,
                height: star.size,
                "--star-dur": star.dur,
                "--star-delay": star.delay,
              } as CSSProperties
            }
          />
        ))}
        <span className={`${styles.blueShootingStar} ${styles.blueShootingStarA}`} />
        <span className={`${styles.blueShootingStar} ${styles.blueShootingStarB}`} />

        {/* 3. Layer 2: Separated 2K golden full moon + Dong Son bronze drum halo + Lac bird flock */}
        <div className={styles.moonGlowPulse} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/blue-dong-son-ring.webp"
          alt=""
          draggable={false}
          className={styles.blueDongSonMoonRing}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/blue-moon-2k.webp"
          alt=""
          fetchPriority={theme === "blue" ? "high" : "low"}
          draggable={false}
          className={styles.blueMoonImg}
        />

        {/* 3b. Vietnamese Lac bird flock gliding across the moonlit sapphire sky */}
        {BLUE_LAC_BIRDS.map((bird) => (
          <div
            key={bird.id}
            className={styles.blueLacBird}
            style={
              {
                top: bird.top,
                width: bird.width,
                "--lb-dur": bird.dur,
                "--lb-delay": bird.delay,
                "--lb-bob-dur": bird.bobDur,
                "--lb-bob-y": bird.bobY,
                "--lb-opacity": bird.opacity,
              } as CSSProperties
            }
          >
            <div className={styles.blueLacBirdInner}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={bird.src}
                alt=""
                draggable={false}
                className={styles.blueLacBirdImg}
              />
            </div>
          </div>
        ))}

        {/* 4. Drifting 3D metallic gold auspicious clouds matching mau_xanh.png */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/blue-cloud-gold.webp"
          alt=""
          draggable={false}
          className={`${styles.blueCloud} ${styles.blueCloudMoon}`}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/blue-cloud-gold.webp"
          alt=""
          draggable={false}
          className={`${styles.blueCloud} ${styles.blueCloudTop}`}
        />

        {/* 4b. Staggered festive firework bursts blooming in the midnight sapphire sky */}
        {BLUE_FIREWORKS.map((fw) => (
          <div
            key={fw.id}
            className={styles.blueFireworkBurst}
            style={
              {
                left: fw.left,
                top: fw.top,
                width: fw.width,
                "--fw-dur": fw.dur,
                "--fw-delay": fw.delay,
                "--fw-opacity": fw.opacity,
              } as CSSProperties
            }
          >
            <span
              className={`${styles.blueFireworkFlash} ${
                fw.tone === "sapphire"
                  ? styles.blueFireworkFlashSapphire
                  : styles.blueFireworkFlashGold
              }`}
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={fw.src}
              alt=""
              draggable={false}
              className={styles.blueFireworkImg}
            />
          </div>
        ))}

        {/* 5. Layer 3: Distant 2K sapphire mountain ranges with slow parallax */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/blue-mountains-far-2k.webp"
          alt=""
          fetchPriority={theme === "blue" ? "high" : "low"}
          draggable={false}
          className={styles.blueMountainsFar}
        />

        {/* Soft atmospheric mountain valley mist gliding between far and near ridges */}
        <div className={styles.valleyMistA} />
        <div className={styles.valleyMistB} />

        {/* 5b. Distant glowing sky lanterns rising from behind the foreground cliffs */}
        {BLUE_SKY_LANTERNS_FAR.map((sl) => (
          <div
            key={sl.id}
            className={styles.blueSkyLantern}
            style={
              {
                left: sl.left,
                top: sl.top,
                width: sl.width,
                "--sl-dur": sl.dur,
                "--sl-delay": sl.delay,
                "--sl-drift": sl.driftX,
                "--sl-rise": sl.riseY,
                "--sl-sway-dur": sl.swayDur,
                "--sl-sway-deg": sl.swayDeg,
                "--sl-opacity": sl.opacity,
              } as CSSProperties
            }
          >
            <div className={styles.blueSkyLanternInner}>
              <span className={styles.blueSkyLanternAura} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={sl.src}
                alt=""
                draggable={false}
                className={styles.blueSkyLanternImg}
              />
            </div>
          </div>
        ))}

        {/* 6. Layer 4: Razor-sharp 2K foreground rocky slopes & royal pavilion */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/blue-mountains-near-pavilion-2k.webp"
          alt=""
          fetchPriority={theme === "blue" ? "high" : "low"}
          draggable={false}
          className={styles.blueMountainsNear}
        />

        {/* 6b. Mid-ground glowing sky lanterns drifting upward into the night sky */}
        {BLUE_SKY_LANTERNS_NEAR.map((sl) => (
          <div
            key={sl.id}
            className={styles.blueSkyLantern}
            style={
              {
                left: sl.left,
                top: sl.top,
                width: sl.width,
                "--sl-dur": sl.dur,
                "--sl-delay": sl.delay,
                "--sl-drift": sl.driftX,
                "--sl-rise": sl.riseY,
                "--sl-sway-dur": sl.swayDur,
                "--sl-sway-deg": sl.swayDeg,
                "--sl-opacity": sl.opacity,
              } as CSSProperties
            }
          >
            <div className={styles.blueSkyLanternInner}>
              <span className={styles.blueSkyLanternAura} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={sl.src}
                alt=""
                draggable={false}
                className={styles.blueSkyLanternImg}
              />
            </div>
          </div>
        ))}

        {/* 7. Swinging Hội An silk lanterns on pavilion eaves, warm glow & rising light wisps */}
        <div
          className={`${styles.pavilionLanternSlot} ${styles.pavilionLanternLeft}`}
          style={{ "--sway-deg": "4.6deg", "--sway-dur": "4.8s", "--sway-delay": "-0.6s" } as CSSProperties}
        >
          <span className={styles.pavilionLanternAura} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/blue-hoian-lantern.webp"
            alt=""
            draggable={false}
            className={styles.pavilionLanternImg}
          />
        </div>
        <div
          className={`${styles.pavilionLanternSlot} ${styles.pavilionLanternRight}`}
          style={{ "--sway-deg": "5.2deg", "--sway-dur": "4.2s", "--sway-delay": "-2.1s" } as CSSProperties}
        >
          <span className={styles.pavilionLanternAura} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/blue-hoian-lantern.webp"
            alt=""
            draggable={false}
            className={styles.pavilionLanternImg}
          />
        </div>
        <span className={`${styles.pavilionGlow} ${styles.pavilionGlowA}`} />
        <span className={`${styles.pavilionGlow} ${styles.pavilionGlowB}`} />
        <span className={`${styles.pavilionGlow} ${styles.pavilionGlowC}`} />
        <span className={`${styles.pavilionWisp} ${styles.pavilionWispA}`} />
        <span className={`${styles.pavilionWisp} ${styles.pavilionWispB}`} />

        {/* 7. Hero Flowing Golden Silk Ribbons (translucent golden organza silk warped at 60fps) */}
        <Tet2027BlueSilkCanvas
          active={theme === "blue"}
          animated={animated}
          className={styles.blueSilkCanvas}
        />
        <div className={styles.silkRibbonSheen} />

        {/* 8. Animated navy pleated folding fans & 3D golden flower clusters (bottom corners) */}
        <div className={`${styles.blueFanWrap} ${styles.blueFanLeft}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/blue-fan-navy.webp"
            alt=""
            draggable={false}
            className={styles.blueFanImg}
          />
        </div>
        <div className={`${styles.blueFanWrap} ${styles.blueFanRightBack}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/blue-fan-navy.webp"
            alt=""
            draggable={false}
            className={styles.blueFanImg}
          />
        </div>
        <div className={`${styles.blueFanWrap} ${styles.blueFanRightFront}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/blue-fan-navy.webp"
            alt=""
            draggable={false}
            className={styles.blueFanImg}
          />
        </div>

        {/* Vietnamese golden lotus clusters blooming at bottom corners in front of navy fans */}
        <div className={`${styles.blueLotusSlot} ${styles.blueLotusLeft}`}>
          <span className={styles.blueLotusAura} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/blue-lotus-gold.webp"
            alt=""
            draggable={false}
            className={styles.blueLotusImg}
          />
        </div>
        <div className={`${styles.blueLotusSlot} ${styles.blueLotusRight}`}>
          <span className={styles.blueLotusAura} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/blue-lotus-gold.webp"
            alt=""
            draggable={false}
            className={`${styles.blueLotusImg} ${styles.blueLotusMirror}`}
          />
        </div>

        {/* 8. Drifting 3D champagne-gold petals floating on the night breeze */}
        {BLUE_PETALS.map((petal) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={petal.id}
            src="/festive/tet/v2/blue-petal-gold.webp"
            alt=""
            draggable={false}
            className={styles.bluePetal}
            style={
              {
                left: petal.left,
                top: petal.top,
                width: petal.size,
                "--petal-dur": petal.dur,
                "--petal-delay": petal.delay,
                "--petal-dx": petal.driftX,
                "--petal-dy": petal.driftY,
                "--petal-rot": petal.rot,
              } as CSSProperties
            }
          />
        ))}

        {/* 11. Top-Left Swaying Hoa Đào Branch + 2 Independently Swinging Hội An Silk Lanterns */}
        <div className={`${styles.cornerBranchGroup} ${styles.topLeftBranchGroup}`}>
          <div
            className={`${styles.hangingLanternSlot} ${styles.daoLanternPrimary}`}
            style={{ "--sway-deg": "3.4deg", "--sway-dur": "5.1s", "--sway-delay": "-0.8s" } as CSSProperties}
          >
            <span className={styles.goldLanternHalo} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/v2/blue-hoian-lantern.webp"
              alt=""
              draggable={false}
              className={styles.lanternImg}
            />
          </div>

          <div
            className={`${styles.hangingLanternSlot} ${styles.daoLanternSecondary}`}
            style={{ "--sway-deg": "4.2deg", "--sway-dur": "4.3s", "--sway-delay": "-2.4s" } as CSSProperties}
          >
            <span className={styles.goldLanternHalo} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/v2/blue-hoian-lantern.webp"
              alt=""
              draggable={false}
              className={styles.lanternImg}
            />
          </div>

          {/* Hanging Lucky Red Envelopes on Blue-Theme Hoa Đào branch */}
          <div
            className={`${styles.blueEnvelopeSlot} ${styles.blueDaoEnvInner}`}
            style={{ "--sway-deg": "5.5deg", "--sway-dur": "4.2s", "--sway-delay": "-1.1s" } as CSSProperties}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/v2/hai-loc-envelope.webp"
              alt=""
              draggable={false}
              className={styles.branchEnvelopeImg}
            />
          </div>
          <div
            className={`${styles.blueEnvelopeSlot} ${styles.blueDaoEnvTip}`}
            style={{ "--sway-deg": "6.3deg", "--sway-dur": "3.8s", "--sway-delay": "-2.5s" } as CSSProperties}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/v2/hai-loc-envelope.webp"
              alt=""
              draggable={false}
              className={styles.branchEnvelopeImg}
            />
          </div>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/hoa-dao-branch.webp"
            alt=""
            draggable={false}
            className={`${styles.branchSprite} ${styles.branchSwayLeft}`}
          />
        </div>

        {/* 12. Right-Side Swaying Golden Hoa Mai Branch (Đào Bắc – Mai Nam pairing) + Swinging Hội An Lantern */}
        <div className={`${styles.cornerBranchGroup} ${styles.blueHoaMaiGroup}`}>
          <div
            className={`${styles.hangingLanternSlot} ${styles.blueMaiLanternSlot}`}
            style={{ "--sway-deg": "3.8deg", "--sway-dur": "4.9s", "--sway-delay": "-1.6s" } as CSSProperties}
          >
            <span className={styles.goldLanternHalo} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/v2/blue-hoian-lantern.webp"
              alt=""
              draggable={false}
              className={styles.lanternImg}
            />
          </div>

          {/* Hanging Lucky Red Envelopes on Blue-Theme Hoa Mai branch */}
          <div
            className={`${styles.blueEnvelopeSlot} ${styles.blueMaiEnvTip}`}
            style={{ "--sway-deg": "5.8deg", "--sway-dur": "4.1s", "--sway-delay": "-0.7s" } as CSSProperties}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/v2/hai-loc-envelope.webp"
              alt=""
              draggable={false}
              className={styles.branchEnvelopeImg}
            />
          </div>
          <div
            className={`${styles.blueEnvelopeSlot} ${styles.blueMaiEnvEdge}`}
            style={{ "--sway-deg": "5.1deg", "--sway-dur": "4.6s", "--sway-delay": "-2.2s" } as CSSProperties}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/v2/hai-loc-envelope.webp"
              alt=""
              draggable={false}
              className={styles.branchEnvelopeImg}
            />
          </div>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/blue-hoamai-branch.webp"
            alt=""
            draggable={false}
            className={`${styles.branchSprite} ${styles.blueHoaMaiImg} ${styles.branchSwayRight}`}
          />
        </div>
      </div>

      {/* Occasional Golden Dragon soaring across the sky (both themes) */}
      <Tet2027DragonFlyby
        theme={theme}
        animated={animated}
        triggerToken={dragonTriggerToken}
        onActiveChange={onDragonActiveChange}
      />
    </div>
  );
}
