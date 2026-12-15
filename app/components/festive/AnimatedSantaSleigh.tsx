"use client";

/**
 * Multi-frame Live2D-rigged animated Santa Claus & Ornate Gift Sleigh (540×405 aspect).
 * Combines hand-painted expression keyframes (smile, natural blink, hearty "Ho Ho Ho!" laugh),
 * dual-frame flexed waving arm, fluttering hat pom-pom, and swinging prow candlelight lantern.
 */
export function AnimatedSantaSleigh({ className = "" }: { className?: string }) {
  return (
    <div className={`santa-rig-root ${className}`} aria-hidden="true">
      {/* Layer 1 (Back): Two-Joint Articulated Waving Arm (Shoulder swing + silky wrist follow-through) */}
      <div className="santa-rig-part santa-rig-arm-group">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/noel/santa-arm-hand.webp"
          alt=""
          draggable={false}
          className="santa-rig-part santa-rig-arm-hand"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/noel/santa-arm-sleeve.webp"
          alt=""
          draggable={false}
          className="santa-rig-part santa-rig-arm-sleeve"
        />
      </div>

      {/* Layer 2 (Mid): Ornate Sleigh, Gift Sack & Seated Santa Torso */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/festive/noel/santa-sleigh-base.webp"
        alt=""
        draggable={false}
        className="santa-rig-part santa-rig-base"
      />

      {/* Layer 3 (Front-Top): Hierarchical Head Group (Fluttering Hat Tail + Head + Blink + Laugh) */}
      <div className="santa-rig-part santa-rig-head-group">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/noel/santa-hat-tail.webp"
          alt=""
          draggable={false}
          className="santa-rig-part santa-rig-hat-tail"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/noel/santa-head.webp"
          alt=""
          draggable={false}
          className="santa-rig-part santa-rig-head-base"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/noel/santa-head-blink.webp"
          alt=""
          draggable={false}
          className="santa-rig-part santa-rig-head-blink"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/noel/santa-head-laugh.webp"
          alt=""
          draggable={false}
          className="santa-rig-part santa-rig-head-laugh"
        />
      </div>

      {/* Layer 4 (Prow): Swinging Brass Lantern + Flickering Warm Glow */}
      <div className="santa-rig-part santa-rig-lantern-group">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/noel/santa-sleigh-lantern.webp"
          alt=""
          draggable={false}
          className="santa-rig-part santa-rig-lantern-img"
        />
        <span className="santa-rig-lantern-glow" />
      </div>
    </div>
  );
}
