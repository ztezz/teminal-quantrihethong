export function LiquidGlassCanvas() {
  return (
    <div
      aria-hidden="true"
      className="liquid-glass-canvas fixed inset-0 -z-10 pointer-events-none overflow-hidden"
    >
      <div className="liquid-glass-canvas-image" />
      <div className="liquid-glass-canvas-scrim" />
      <div className="liquid-glass-mesh-layer">
        <div className="liquid-glass-orb liquid-glass-orb-1" />
        <div className="liquid-glass-orb liquid-glass-orb-2" />
        <div className="liquid-glass-orb liquid-glass-orb-3" />
        <div className="liquid-glass-orb liquid-glass-orb-4" />
        <div className="liquid-glass-orb liquid-glass-orb-5" />
        <div className="liquid-glass-orb liquid-glass-orb-6" />
      </div>
      <div className="liquid-glass-canvas-sheen" />
    </div>
  );
}
