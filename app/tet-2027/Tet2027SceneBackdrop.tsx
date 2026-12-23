"use client";

import type { CSSProperties } from "react";
import {
  FireworkBurstSvg,
  RedLuckyKnotSvg,
  SkyLanternSvg,
} from "./Tet2027Ornaments";
import styles from "./tet-2027.module.css";

export type Tet2027Theme = "red" | "blue";

interface Tet2027SceneBackdropProps {
  theme: Tet2027Theme;
  animated: boolean;
}

const RED_SKY_LANTERNS = [
  { id: "rsl-1", left: "27.5%", top: "15%", width: "clamp(28px, 3vw, 48px)", dur: "14s", delay: "-2s", drift: "10px", rise: "-26px", rotate: "-5deg" },
  { id: "rsl-2", left: "70.5%", top: "14.5%", width: "clamp(20px, 2vw, 32px)", dur: "16s", delay: "-6s", drift: "-8px", rise: "-22px", rotate: "4deg" },
  { id: "rsl-3", left: "78%", top: "32%", width: "clamp(32px, 3.6vw, 56px)", dur: "13s", delay: "-4s", drift: "-12px", rise: "-30px", rotate: "6deg" },
  { id: "rsl-4", left: "19%", top: "68%", width: "clamp(18px, 1.8vw, 28px)", dur: "18s", delay: "-9s", drift: "14px", rise: "-36px", rotate: "-4deg" },
];

const RED_GOLD_FLAKES = [
  { id: "gf-1", left: "18.5%", top: "39.5%", size: "18px", dur: "7.5s", delay: "-1.2s", rot: "25deg" },
  { id: "gf-2", left: "22.5%", top: "77%", size: "22px", dur: "8.8s", delay: "-3.4s", rot: "-18deg" },
  { id: "gf-3", left: "86.5%", top: "47.5%", size: "15px", dur: "6.9s", delay: "-2.1s", rot: "42deg" },
  { id: "gf-4", left: "15.8%", top: "61%", size: "11px", dur: "7.8s", delay: "-4.5s", rot: "-32deg" },
  { id: "gf-5", left: "71%", top: "96.5%", size: "13px", dur: "8.2s", delay: "-0.8s", rot: "16deg" },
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
          THEME 1: IMPERIAL CRIMSON & GOLD (MẪU ĐỎ — 100% faithful to mau_do.png)
          ==================================================================== */}
      <div
        className={`${styles.themeLayer} ${
          theme === "red" ? styles.themeLayerVisible : styles.themeLayerHidden
        }`}
      >
        {/* Base velvet imperial crimson gradient + soft golden central aura */}
        <div className={styles.redBaseGradient} />
        <div className={styles.redAmbientGlow} />

        {/* 4 Corner Rotating Dong Son Bronze Drum Mandalas */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/dong-son-drum.webp"
          alt=""
          draggable={false}
          className={`${styles.drumMandala} ${styles.drumTopLeft}`}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/dong-son-drum.webp"
          alt=""
          draggable={false}
          className={`${styles.drumMandala} ${styles.drumTopRight}`}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/dong-son-drum.webp"
          alt=""
          draggable={false}
          className={`${styles.drumMandala} ${styles.drumBottomLeft}`}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/dong-son-drum.webp"
          alt=""
          draggable={false}
          className={`${styles.drumMandala} ${styles.drumBottomRight}`}
        />

        {/* Ambient Golden Starburst Fireworks */}
        <FireworkBurstSvg className={`${styles.ambientFirework} ${styles.fwRedLeftLg}`} />
        <FireworkBurstSvg className={`${styles.ambientFirework} ${styles.fwRedLeftSm}`} />
        <FireworkBurstSvg className={`${styles.ambientFirework} ${styles.fwRedRightLg}`} />
        <FireworkBurstSvg className={`${styles.ambientFirework} ${styles.fwRedRightSm}`} />

        {/* Floating Glowing Paper Sky Lanterns */}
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

        {/* Drifting Sculpted Golden Auspicious Clouds */}
        <div className={`${styles.goldCloudWrap} ${styles.goldCloudLeft}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/gold-cloud.webp"
            alt=""
            draggable={false}
            className={styles.goldCloudImg}
          />
        </div>
        <div className={`${styles.goldCloudWrap} ${styles.goldCloudRightSm}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/gold-cloud.webp"
            alt=""
            draggable={false}
            className={styles.goldCloudImg}
          />
        </div>
        <div className={`${styles.goldCloudWrap} ${styles.goldCloudRightLg}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/gold-cloud.webp"
            alt=""
            draggable={false}
            className={styles.goldCloudImg}
          />
        </div>

        {/* Floating Gold-Leaf Flakes */}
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

        {/* Top-Left Swaying Hoa Đào Branch + 2 Independently Swinging Red Silk Lanterns */}
        <div className={`${styles.cornerBranchGroup} ${styles.topLeftBranchGroup}`}>
          {/* Lantern 1 (left, larger) hanging from branch */}
          <div
            className={`${styles.hangingLanternSlot} ${styles.daoLanternPrimary}`}
            style={{ "--sway-deg": "3.6deg", "--sway-dur": "4.9s", "--sway-delay": "-0.6s" } as CSSProperties}
          >
            <span className={styles.redLanternHalo} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/v2/red-lantern.webp"
              alt=""
              draggable={false}
              className={styles.lanternImg}
            />
          </div>

          {/* Lantern 2 (right, slightly higher/smaller) hanging from branch */}
          <div
            className={`${styles.hangingLanternSlot} ${styles.daoLanternSecondary}`}
            style={{ "--sway-deg": "4.3deg", "--sway-dur": "4.2s", "--sway-delay": "-2.1s" } as CSSProperties}
          >
            <span className={styles.redLanternHalo} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/v2/red-lantern.webp"
              alt=""
              draggable={false}
              className={styles.lanternImg}
            />
          </div>

          {/* Sweeping Pink Hoa Đào Branch on top */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/hoa-dao-branch.webp"
            alt=""
            draggable={false}
            className={`${styles.branchSprite} ${styles.branchSwayLeft}`}
          />
        </div>

        {/* Top-Right Swaying Hoa Mai Branch + Red Silk Lantern + 2 Swinging Lucky Knots */}
        <div className={`${styles.cornerBranchGroup} ${styles.topRightBranchGroup}`}>
          {/* Inner-left hanging red lucky knot */}
          <div
            className={`${styles.hangingKnotSlot} ${styles.maiKnotInner}`}
            style={{ "--sway-deg": "5deg", "--sway-dur": "4.1s", "--sway-delay": "-1.2s" } as CSSProperties}
          >
            <RedLuckyKnotSvg className={styles.knotSvg} />
          </div>

          {/* Main red silk lantern hanging from Mai branch */}
          <div
            className={`${styles.hangingLanternSlot} ${styles.maiLanternMain}`}
            style={{ "--sway-deg": "3.4deg", "--sway-dur": "5.2s", "--sway-delay": "-1.5s" } as CSSProperties}
          >
            <span className={styles.redLanternHalo} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/v2/red-lantern.webp"
              alt=""
              draggable={false}
              className={styles.lanternImg}
            />
          </div>

          {/* Outer-right hanging red lucky knot */}
          <div
            className={`${styles.hangingKnotSlot} ${styles.maiKnotOuter}`}
            style={{ "--sway-deg": "4.6deg", "--sway-dur": "4.6s", "--sway-delay": "-2.8s" } as CSSProperties}
          >
            <RedLuckyKnotSvg className={styles.knotSvg} />
          </div>

          {/* Sweeping Golden-Yellow Hoa Mai Branch on top */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/hoa-mai-branch.webp"
            alt=""
            draggable={false}
            className={`${styles.branchSprite} ${styles.branchSwayRight}`}
          />
        </div>

        {/* Bottom-Left Tet Treasure Cluster (Coins, Bánh Chưng, Peach Blossom) */}
        <div className={`${styles.bottomTreasure} ${styles.bottomTreasureLeft}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/red-bottom-left.webp"
            alt=""
            draggable={false}
            className={styles.treasureImg}
          />
        </div>

        {/* Bottom-Right Tet Treasure Cluster (Mai Flower, Coin, Bao Lì Xì, Gold Ingot) */}
        <div className={`${styles.bottomTreasure} ${styles.bottomTreasureRight}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/red-bottom-right.webp"
            alt=""
            draggable={false}
            className={styles.treasureImg}
          />
        </div>
      </div>

      {/* ====================================================================
          THEME 2: MIDNIGHT SAPPHIRE & MOONLIT GOLD (MẪU XANH — 100% faithful to mau_xanh.png)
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
