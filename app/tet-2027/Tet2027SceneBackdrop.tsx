"use client";

import type { CSSProperties } from "react";
import { FireworkBurstSvg, SkyLanternSvg } from "./Tet2027Ornaments";
import styles from "./tet-2027.module.css";

export type Tet2027Theme = "red" | "blue";

interface Tet2027SceneBackdropProps {
  theme: Tet2027Theme;
  animated: boolean;
}

const RED_SKY_LANTERNS = [
  { id: "rsl-1", left: "27.4%", top: "14.5%", width: "clamp(26px, 2.8vw, 44px)", dur: "14s", delay: "-2s", drift: "9px", rise: "-24px", rotate: "-5deg" },
  { id: "rsl-2", left: "70%", top: "14%", width: "clamp(18px, 1.8vw, 30px)", dur: "16s", delay: "-6s", drift: "-8px", rise: "-20px", rotate: "4deg" },
  { id: "rsl-3", left: "77.6%", top: "31.5%", width: "clamp(30px, 3.4vw, 52px)", dur: "13s", delay: "-4s", drift: "-11px", rise: "-28px", rotate: "6deg" },
];

const RED_GOLD_FLAKES = [
  { id: "gf-1", left: "26.5%", top: "48%", size: "13px", dur: "7.5s", delay: "-1.2s", rot: "25deg" },
  { id: "gf-2", left: "73%", top: "52%", size: "12px", dur: "8.4s", delay: "-3.4s", rot: "-22deg" },
  { id: "gf-3", left: "24%", top: "74%", size: "14px", dur: "7.8s", delay: "-4.5s", rot: "-32deg" },
  { id: "gf-4", left: "71%", top: "95%", size: "12px", dur: "8.2s", delay: "-0.8s", rot: "16deg" },
];

const BLUE_STARS = [
  { id: "bs-1", left: "24%", top: "10%", size: "4px", dur: "3.6s", delay: "-0.5s" },
  { id: "bs-2", left: "34%", top: "19%", size: "3px", dur: "4.4s", delay: "-1.8s" },
  { id: "bs-3", left: "66%", top: "16%", size: "4px", dur: "3.9s", delay: "-2.6s" },
  { id: "bs-4", left: "75%", top: "9%", size: "3px", dur: "4.8s", delay: "-1.1s" },
  { id: "bs-5", left: "19%", top: "34%", size: "3px", dur: "5.2s", delay: "-3.0s" },
  { id: "bs-6", left: "79%", top: "36%", size: "4px", dur: "4.1s", delay: "-0.9s" },
  { id: "bs-7", left: "62%", top: "31%", size: "3px", dur: "4.6s", delay: "-2.2s" },
  { id: "bs-8", left: "38%", top: "8%", size: "3px", dur: "3.8s", delay: "-1.5s" },
];

export function Tet2027SceneBackdrop({
  theme,
  animated,
}: Tet2027SceneBackdropProps) {
  return (
    <div
      className={`${styles.sceneBackdrop} ${animated ? "" : styles.scenePaused}`}
      aria-hidden="true"
    >
      {/* ====================================================================
          THEME 1: IMPERIAL CRIMSON BROCADE & SILK RIBBONS (MẪU ĐỎ V2 — mau_do_v2.png)
          ==================================================================== */}
      <div
        className={`${styles.themeLayer} ${
          theme === "red" ? styles.themeLayerVisible : styles.themeLayerHidden
        }`}
      >
        {/* Full-bleed crimson silk brocade, flowing red-gold ribbons, gold clouds, branches & treasures */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/red-v2-backdrop.webp"
          alt=""
          fetchPriority={theme === "red" ? "high" : "low"}
          draggable={false}
          className={styles.redLandscapeImg}
        />

        {/* Warm breathing golden central aura behind the mascot & countdown */}
        <div className={styles.redAmbientGlow} />

        {/* Flowing golden light sheen sweeping smoothly across the crimson silk ribbons */}
        <div className={styles.redSilkSheen} />

        {/* Soft warm golden atmospheric mist gliding across the clouds */}
        <div className={styles.redMistA} />
        <div className={styles.redMistB} />

        {/* Pulsing warm candlelight glow halos aligned over the 3 red lanterns */}
        <span className={`${styles.redV2LanternGlow} ${styles.redV2LanternLeftA}`} />
        <span className={`${styles.redV2LanternGlow} ${styles.redV2LanternLeftB}`} />
        <span className={`${styles.redV2LanternGlow} ${styles.redV2LanternRight}`} />

        {/* Living twinkling golden starburst overlay over the upper fireworks */}
        <FireworkBurstSvg className={`${styles.ambientFirework} ${styles.fwRedV2Left}`} />
        <FireworkBurstSvg className={`${styles.ambientFirework} ${styles.fwRedV2Right}`} />

        {/* Independently floating glowing paper sky lanterns */}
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

        {/* Shimmering floating gold-leaf flakes */}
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
        {/* Full-bleed clean moonlit mountains, full moon, pavilion, golden ribbon & fans */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/blue-backdrop.webp"
          alt=""
          fetchPriority={theme === "blue" ? "high" : "low"}
          draggable={false}
          className={styles.blueLandscapeImg}
        />

        {/* Luminous pulsing moonlight halo over top-right full moon */}
        <div className={styles.moonGlowPulse} />

        {/* Soft valley mist gliding smoothly across the blue mountain ranges */}
        <div className={styles.valleyMistA} />
        <div className={styles.valleyMistB} />

        {/* Flowing golden silk light shimmer sweep */}
        <div className={styles.silkRibbonSheen} />

        {/* Subtle warm candlelight flicker over the right royal pavilion lanterns */}
        <span className={`${styles.pavilionGlow} ${styles.pavilionGlowA}`} />
        <span className={`${styles.pavilionGlow} ${styles.pavilionGlowB}`} />

        {/* Twinkling celestial starlight sparkles */}
        {BLUE_STARS.map((star) => (
          <span
            key={star.id}
            className={styles.blueStar}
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

        {/* Top-Left Swaying Hoa Đào Branch + 2 Independently Swinging Golden Silk Lanterns */}
        <div className={`${styles.cornerBranchGroup} ${styles.topLeftBranchGroup}`}>
          <div
            className={`${styles.hangingLanternSlot} ${styles.daoLanternPrimary}`}
            style={{ "--sway-deg": "3.4deg", "--sway-dur": "5.1s", "--sway-delay": "-0.8s" } as CSSProperties}
          >
            <span className={styles.goldLanternHalo} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/v2/gold-lantern.webp"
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
              src="/festive/tet/v2/gold-lantern.webp"
              alt=""
              draggable={false}
              className={styles.lanternImg}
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
      </div>
    </div>
  );
}
