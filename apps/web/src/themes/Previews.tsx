import type { ThemeId } from "@tg/contracts/themes";

/** A tiny drawing of each theme's layout, for the picker. */
export function ThemePreview({ id, className = "" }: { id: ThemeId; className?: string }) {
  return (
    <svg viewBox="0 0 160 100" className={className} aria-hidden="true">
      <rect width="160" height="100" rx="6" fill="#0c0d0f" />
      {id === "game" && <Game />}
      {id === "tower" && <Tower />}
      {id === "dock" && <Dock />}
      {id === "auto" && (
        <>
          <Game />
          {/* The same menu on a phone. */}
          <rect x="118" y="26" width="32" height="64" rx="5" fill="#0c0d0f" stroke="#ffd100" strokeWidth="1.5" />
          <rect x="122" y="36" width="24" height="16" rx="2" fill="#15171b" />
          <rect x="122" y="60" width="2" height="6" fill="#ffd100" />
          <rect x="126" y="60" width="16" height="6" rx="1" fill="#ffd100" />
          <rect x="126" y="70" width="12" height="3" rx="1" fill="#f3f0e8" opacity=".5" />
          <rect x="126" y="76" width="14" height="3" rx="1" fill="#f3f0e8" opacity=".5" />
          <rect x="126" y="82" width="10" height="3" rx="1" fill="#f3f0e8" opacity=".5" />
        </>
      )}
    </svg>
  );
}

function Content({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <>
      <rect x={x} y={y} width={w} height="22" rx="2" fill="#15171b" />
      <rect x={x} y={y + 28} width={w * 0.48} height="16" rx="2" fill="#15171b" />
      <rect x={x + w * 0.52} y={y + 28} width={w * 0.48} height="16" rx="2" fill="#15171b" />
      <rect x={x} y={y + 50} width={w} height="10" rx="2" fill="#15171b" />
    </>
  );
}

function Game() {
  return (
    <>
      <rect width="160" height="100" fill="#1d2026" />
      <rect width="70" height="100" fill="#0c0d0f" opacity=".85" />
      <path d="M90 92 Q120 40 160 34" stroke="#2a2d33" strokeWidth="7" fill="none" />
      <rect x="8" y="22" width="5" height="9" rx="1" fill="#ffd100" />
      <rect x="16" y="23" width="40" height="7" rx="1.5" fill="#f3f0e8" />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x="12" y={36 + i * 11} width={34 - i * 4} height="6" rx="1.5" fill="#f3f0e8" opacity=".35" />
      ))}
      <rect x="96" y="56" width="56" height="30" rx="4" fill="#15171b" stroke="#2a2d33" />
      <rect x="102" y="62" width="30" height="5" rx="1" fill="#f3f0e8" opacity=".8" />
      <rect x="102" y="74" width="20" height="7" rx="1.5" fill="#ffd100" />
    </>
  );
}

function Tower() {
  return (
    <>
      <rect x="0" y="0" width="44" height="100" fill="#15171b" />
      <rect x="6" y="8" width="28" height="5" rx="1" fill="#f3f0e8" opacity=".8" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <rect x="6" y={24 + i * 11} width="6" height="5" rx="1" fill={i === 1 ? "#ffd100" : "#2a2d33"} />
          <rect x="15" y={24 + i * 11} width="16" height="5" rx="1" fill={i === 1 ? "#f3f0e8" : "#2a2d33"} />
          <rect x="34" y={24 + i * 11} width="5" height="5" rx="1" fill="#2a2d33" />
        </g>
      ))}
      <rect x="6" y="86" width="32" height="7" rx="1.5" fill="#ffd100" />
      <Content x={52} y={10} w={100} />
    </>
  );
}

function Dock() {
  return (
    <>
      <rect x="0" y="0" width="160" height="10" fill="#15171b" />
      <Content x={10} y={16} w={140} />
      <rect x="38" y="78" width="84" height="16" rx="5" fill="#15171b" stroke="#2a2d33" />
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={50 + i * 6} y="80.5" width="4" height="2" rx="1" fill={i < 4 ? "#22c55e" : i < 6 ? "#ffd100" : "#2a2d33"} />
      ))}
      <rect x="71" y="84.5" width="18" height="7" rx="1.5" fill="#0c0d0f" stroke="#ffd100" strokeWidth=".8" />
      {[44, 56, 96, 108].map((x) => (
        <rect key={x} x={x} y="85.5" width="8" height="5" rx="1" fill="#2a2d33" />
      ))}
    </>
  );
}
