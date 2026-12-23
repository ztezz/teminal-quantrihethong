"use client";

import type { CSSProperties } from "react";
import { FireworkBurstSvg, SkyLanternSvg } from "./Tet2027Ornaments";
import { Tet2027BlueSilkCanvas } from "./Tet2027BlueSilkCanvas";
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

        {/* 3. Layer 2: Separated 2K golden full moon + luminous pulsing halo */}
        <div className={styles.moonGlowPulse} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/blue-moon-2k.webp"
          alt=""
          fetchPriority={theme === "blue" ? "high" : "low"}
          draggable={false}
          className={styles.blueMoonImg}
        />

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

        {/* 6. Layer 4: Razor-sharp 2K foreground rocky slopes & royal pavilion */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/blue-mountains-near-pavilion-2k.webp"
          alt=""
          fetchPriority={theme === "blue" ? "high" : "low"}
          draggable={false}
          className={styles.blueMountainsNear}
        />

        {/* 7. Royal pavilion swinging golden lanterns, warm glow & rising light wisps */}
        <div
          className={`${styles.pavilionLanternSlot} ${styles.pavilionLanternLeft}`}
          style={{ "--sway-deg": "4.6deg", "--sway-dur": "4.8s", "--sway-delay": "-0.6s" } as CSSProperties}
        >
          <span className={styles.pavilionLanternAura} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/v2/blue-pavilion-lantern.webp"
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
            src="/festive/tet/v2/blue-pavilion-lantern.webp"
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

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/blue-flowers-gold.webp"
          alt=""
          draggable={false}
          className={`${styles.blueFlowersCluster} ${styles.blueFlowersLeft}`}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/blue-flowers-gold.webp"
          alt=""
          draggable={false}
          className={`${styles.blueFlowersCluster} ${styles.blueFlowersRight}`}
        />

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

        {/* 11. Top-Left Swaying Hoa Đào Branch + 2 Independently Swinging Golden Silk Lanterns */}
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
