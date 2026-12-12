/**
 * Illustrated Dubai-at-dusk skyline. Deterministic from `seed`, so each area or video gets its own scene
 * without loading photos. Used as hero art and as the stand-in for missing video thumbnails.
 */
const SKIES = [
  ["#1b1f3a", "#6b4a6e", "#e38b5a", "#f6c27a"],
  ["#14233a", "#3d5a7a", "#c98a6b", "#f1d1a2"],
  ["#1e1a2e", "#58406a", "#d4775c", "#f3b37a"],
  ["#102a33", "#2f5e66", "#c4946a", "#efd3a0"],
] as const;

function rand(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function hashSeed(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function Skyline({ seed = 1, className = "", spire = true, lit = true }: { seed?: number; className?: string; spire?: boolean; lit?: boolean }) {
  const r = rand(seed);
  const sky = SKIES[seed % SKIES.length];
  const W = 800;
  const H = 600;
  const id = `sk${seed}`;
  const far: { x: number; w: number; h: number }[] = [];
  const near: { x: number; w: number; h: number; cap: number }[] = [];
  for (let x = -20; x < W; ) {
    const w = 30 + r() * 50;
    far.push({ x, w, h: 120 + r() * 180 });
    x += w + 4;
  }
  for (let x = -10; x < W; ) {
    const w = 44 + r() * 70;
    near.push({ x, w, h: 90 + r() * 230, cap: Math.floor(r() * 4) });
    x += w + 10 + r() * 14;
  }
  const spireX = 140 + r() * 520;
  const sunX = 120 + r() * 560;
  const windows: { x: number; y: number; d: number }[] = [];
  if (lit) {
    near.forEach((b) => {
      for (let wy = H - b.h + 18; wy < H - 20; wy += 16) {
        for (let wx = b.x + 8; wx < b.x + b.w - 10; wx += 12) {
          if (r() < 0.16) windows.push({ x: wx, y: wy, d: r() * 6 });
        }
      }
    });
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset=".45" stopColor={sky[1]} />
          <stop offset=".78" stopColor={sky[2]} />
          <stop offset="1" stopColor={sky[3]} />
        </linearGradient>
        <radialGradient id={`${id}g`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#fff4d6" stopOpacity=".95" />
          <stop offset=".35" stopColor="#ffd59a" stopOpacity=".5" />
          <stop offset="1" stopColor="#ffd59a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a1a22" />
          <stop offset="1" stopColor="#0d0d12" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}s)`} />
      <circle cx={sunX} cy={H - 150} r="170" fill={`url(#${id}g)`} className="sun-drift" />
      <circle cx={sunX} cy={H - 150} r="34" fill="#fff1cf" opacity=".9" className="sun-drift" />
      <g fill="#2a2638" opacity=".55">
        {far.map((b, i) => <rect key={i} x={b.x} y={H - b.h - 40} width={b.w} height={b.h + 40} />)}
      </g>
      {spire && (
        <path
          fill="#17161f"
          d={`M${spireX} ${H - 520} L${spireX + 3} ${H - 430} L${spireX + 9} ${H - 360} L${spireX + 16} ${H - 280} L${spireX + 26} ${H - 190} L${spireX + 38} ${H - 90} L${spireX + 46} ${H} L${spireX - 46} ${H} L${spireX - 38} ${H - 90} L${spireX - 26} ${H - 190} L${spireX - 16} ${H - 280} L${spireX - 9} ${H - 360} L${spireX - 3} ${H - 430} Z`}
        />
      )}
      <g fill={`url(#${id}b)`}>
        {near.map((b, i) => (
          <g key={i}>
            {b.cap === 1 ? (
              <path d={`M${b.x} ${H} V${H - b.h + 30} Q${b.x + b.w / 2} ${H - b.h - 20} ${b.x + b.w} ${H - b.h + 30} V${H} Z`} />
            ) : b.cap === 2 ? (
              <path d={`M${b.x} ${H} V${H - b.h} L${b.x + b.w} ${H - b.h + 34} V${H} Z`} />
            ) : (
              <rect x={b.x} y={H - b.h} width={b.w} height={b.h} rx={b.cap === 3 ? 10 : 0} />
            )}
            {b.cap === 0 && <rect x={b.x + b.w / 2 - 1} y={H - b.h - 26} width="2" height="26" />}
          </g>
        ))}
      </g>
      <g fill="#ffd796">
        {windows.map((w, i) => (
          <rect key={i} x={w.x} y={w.y} width="5" height="7" className="twinkle" style={{ animationDelay: `${w.d}s` }} />
        ))}
      </g>
      <rect y={H - 6} width={W} height="6" fill="#0b0b10" />
    </svg>
  );
}
