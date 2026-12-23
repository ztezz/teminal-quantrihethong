"use client";

import type { CSSProperties } from "react";
import styles from "./tet-2027.module.css";

interface CloudSpec {
  id: string;
  variant: 1 | 2;
  top: string;
  width: string;
  opacity: number;
  dur: string;
  delay: string;
  bobDur: string;
  reverse?: boolean;
}

interface LanternSpec {
  id: string;
  x: string;
  y: string;
  width: string;
  deg: string;
  dur: string;
  delay: string;
  tasselDelay: string;
  inner?: boolean;
}

interface SkyLanternSpec {
  id: string;
  left: string;
  size: string;
  dur: string;
  delay: string;
  driftX: string;
}

const CLOUDS: CloudSpec[] = [
  { id: "c1", variant: 1, top: "6%", width: "clamp(108px, 11vw, 178px)", opacity: 0.72, dur: "48s", delay: "-11s", bobDur: "6.4s" },
  { id: "c2", variant: 2, top: "14%", width: "clamp(94px, 9.6vw, 154px)", opacity: 0.64, dur: "56s", delay: "-34s", bobDur: "7.2s", reverse: true },
  { id: "c3", variant: 1, top: "28%", width: "clamp(102px, 10.4vw, 166px)", opacity: 0.56, dur: "64s", delay: "-22s", bobDur: "7.8s" },
  { id: "c4", variant: 2, top: "44%", width: "clamp(88px, 8.8vw, 142px)", opacity: 0.48, dur: "58s", delay: "-45s", bobDur: "6.9s", reverse: true },
  { id: "c5", variant: 1, top: "64%", width: "clamp(112px, 11.4vw, 184px)", opacity: 0.5, dur: "70s", delay: "-8s", bobDur: "8.2s" },
  { id: "c6", variant: 2, top: "78%", width: "clamp(98px, 9.8vw, 156px)", opacity: 0.45, dur: "62s", delay: "-39s", bobDur: "7.5s", reverse: true },
  { id: "c7", variant: 1, top: "88%", width: "clamp(104px, 10.2vw, 164px)", opacity: 0.42, dur: "74s", delay: "-51s", bobDur: "8.6s" },
];

const LEFT_LANTERNS: LanternSpec[] = [
  { id: "l1", x: "14%", y: "22%", width: "27%", deg: "5.2deg", dur: "5.2s", delay: "-0.4s", tasselDelay: "-0.85s" },
  { id: "l2", x: "37%", y: "18.5%", width: "23%", deg: "6.0deg", dur: "4.7s", delay: "-1.9s", tasselDelay: "-2.35s" },
  { id: "l3", x: "59%", y: "10.5%", width: "19%", deg: "6.8deg", dur: "4.3s", delay: "-3.1s", tasselDelay: "-3.5s" },
  { id: "l4", x: "77%", y: "1.5%", width: "15%", deg: "7.2deg", dur: "4.0s", delay: "-1.1s", tasselDelay: "-1.45s", inner: true },
];

const RIGHT_LANTERNS: LanternSpec[] = [
  { id: "r4", x: "23%", y: "1.5%", width: "15%", deg: "7.0deg", dur: "4.2s", delay: "-2.4s", tasselDelay: "-2.75s", inner: true },
  { id: "r3", x: "41%", y: "10.5%", width: "19%", deg: "6.4deg", dur: "4.6s", delay: "-0.7s", tasselDelay: "-1.08s" },
  { id: "r2", x: "63%", y: "18.5%", width: "23%", deg: "5.6deg", dur: "5.0s", delay: "-3.3s", tasselDelay: "-3.72s" },
  { id: "r1", x: "86%", y: "22%", width: "27%", deg: "4.9deg", dur: "5.5s", delay: "-1.5s", tasselDelay: "-1.95s" },
];

const SKY_LANTERNS: SkyLanternSpec[] = [
  { id: "sl1", left: "7%", size: "20px", dur: "18s", delay: "-2s", driftX: "24px" },
  { id: "sl2", left: "16%", size: "15px", dur: "23s", delay: "-10s", driftX: "-18px" },
  { id: "sl3", left: "27%", size: "13px", dur: "26s", delay: "-17s", driftX: "16px" },
  { id: "sl4", left: "48%", size: "12px", dur: "28s", delay: "-6s", driftX: "-14px" },
  { id: "sl5", left: "69%", size: "14px", dur: "24s", delay: "-14s", driftX: "-20px" },
  { id: "sl6", left: "81%", size: "17px", dur: "20s", delay: "-4s", driftX: "22px" },
  { id: "sl7", left: "92%", size: "21px", dur: "19s", delay: "-12s", driftX: "-16px" },
];

function FestoonLanterns({ side }: { side: "left" | "right" }) {
  const lanterns = side === "left" ? LEFT_LANTERNS : RIGHT_LANTERNS;
  const cordPath =
    side === "left" ? "M -6 52 Q 160 62 318 -4" : "M 396 52 Q 230 62 72 -4";
  const gradId = `tet2027-cord-${side}`;

  return (
    <div
      className={`${styles.festoon} ${
        side === "left" ? styles.festoonLeft : styles.festoonRight
      }`}
    >
      <svg viewBox="0 0 390 235" fill="none" className={styles.festoonCord}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="390" y2="75" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#fef08a" />
          </linearGradient>
        </defs>
        <path
          d={cordPath}
          stroke="rgba(30, 5, 10, 0.55)"
          strokeWidth="3.4"
          strokeLinecap="round"
          transform="translate(0 2)"
        />
        <path
          d={cordPath}
          stroke={`url(#${gradId})`}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>

      {lanterns.map((item) => (
        <div
          key={item.id}
          className={`${styles.lanternAnchor} ${item.inner ? styles.lanternInner : ""}`}
          style={{ left: item.x, top: item.y, width: item.width }}
        >
          <div
            className={styles.lanternPendulum}
            style={
              {
                "--sway-deg": item.deg,
                "--sway-dur": item.dur,
                "--sway-delay": item.delay,
              } as CSSProperties
            }
          >
            <span className={styles.lanternHalo} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/login-lantern-body.webp"
              alt=""
              draggable={false}
              className={styles.lanternBody}
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/login-lantern-tassel.webp"
              alt=""
              draggable={false}
              className={styles.lanternTassel}
              style={
                {
                  "--tassel-deg": item.deg,
                  "--sway-dur": item.dur,
                  "--tassel-delay": item.tasselDelay,
                } as CSSProperties
              }
            />
          </div>
        </div>
      ))}
    </div>
  );
}

interface Tet2027SceneBackdropProps {
  animated: boolean;
}

export function Tet2027SceneBackdrop({ animated }: Tet2027SceneBackdropProps) {
  return (
    <div
      className={`${styles.sceneBackdrop} ${animated ? "" : styles.scenePaused}`}
      aria-hidden="true"
    >
      {/* Full-bleed Tet 2027 artwork painting with slow living Ken Burns motion */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/festive/tet/tet-2027-hero.jpg"
        alt=""
        fetchPriority="high"
        draggable={false}
        className={styles.fullBleedPainting}
      />
      <div className={styles.paintingVignette} />
      <div className={styles.paintingSheen} />

      {/* Breathing crimson & gold aurora waves */}
      <div className={styles.auroraWaveA} />
      <div className={styles.auroraWaveB} />

      {/* Drifting auspicious clouds behind the page */}
      <div className={styles.cloudsLayer}>
        {CLOUDS.map((cloud) => (
          <div
            key={cloud.id}
            className={`${styles.cloudTrack} ${
              cloud.reverse ? styles.cloudRtl : styles.cloudLtr
            }`}
            style={
              {
                top: cloud.top,
                width: cloud.width,
                "--cloud-opacity": cloud.opacity,
                "--cloud-dur": cloud.dur,
                "--cloud-delay": cloud.delay,
              } as CSSProperties
            }
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={
                cloud.variant === 1
                  ? "/festive/tet/login-cloud-1-dark.webp"
                  : "/festive/tet/login-cloud-2-dark.webp"
              }
              alt=""
              draggable={false}
              className={styles.cloudSprite}
              style={{ animationDuration: cloud.bobDur }}
            />
          </div>
        ))}
      </div>

      {/* Rising glowing sky lanterns */}
      <div className={styles.skyLanternsLayer}>
        {SKY_LANTERNS.map((sl) => (
          <span
            key={sl.id}
            className={styles.skyLantern}
            style={
              {
                left: sl.left,
                "--sl-size": sl.size,
                "--sl-dur": sl.dur,
                "--sl-delay": sl.delay,
                "--sl-drift": sl.driftX,
              } as CSSProperties
            }
          />
        ))}
      </div>

      {/* Top-Left & Top-Right Swaying Hanging Red Silk Lanterns */}
      <FestoonLanterns side="left" />
      <FestoonLanterns side="right" />

      {/* Mid-Left Swaying Hoa Mai Branch with Swinging Lì Xì, Coin & Tassel */}
      <div className={`${styles.sideBranch} ${styles.maiLeft}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/login-mai-left-branch.webp"
          alt=""
          draggable={false}
          className={styles.branchLayer}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/login-mai-left-lixi.webp"
          alt=""
          draggable={false}
          className={`${styles.branchLayer} ${styles.swingCharmA}`}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/login-mai-left-coin.webp"
          alt=""
          draggable={false}
          className={`${styles.branchLayer} ${styles.swingCharmB}`}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/login-mai-left-tassel.webp"
          alt=""
          draggable={false}
          className={`${styles.branchLayer} ${styles.swingCharmC}`}
        />
      </div>

      {/* Mid-Right Swaying Hoa Mai Branch with Swinging Lì Xì, Coin & Tassel */}
      <div className={`${styles.sideBranch} ${styles.maiRight}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/login-mai-right-branch.webp"
          alt=""
          draggable={false}
          className={styles.branchLayer}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/login-mai-right-coin.webp"
          alt=""
          draggable={false}
          className={`${styles.branchLayer} ${styles.swingCharmB}`}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/login-mai-right-lixi.webp"
          alt=""
          draggable={false}
          className={`${styles.branchLayer} ${styles.swingCharmA}`}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/login-mai-right-tassel.webp"
          alt=""
          draggable={false}
          className={`${styles.branchLayer} ${styles.swingCharmC}`}
        />
      </div>

      {/* Bottom-Left & Bottom-Right Swaying Blooming Hoa Đào Branches */}
      <div className={`${styles.sideBranch} ${styles.daoLeft}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/login-dao-left.webp"
          alt=""
          draggable={false}
          className={styles.branchLayer}
        />
      </div>

      <div className={`${styles.sideBranch} ${styles.daoRight}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/login-dao-right.webp"
          alt=""
          draggable={false}
          className={styles.branchLayer}
        />
      </div>
    </div>
  );
}
