import type { QuestionKey } from "@/lib/life";

/* One fixed illustration per "What do I want?" question. Hand-drawn style inline SVGs with
   fixed pastel colours, so they look the same in light and dark mode. */

const INK = "#3D3048";
const HAND = { fontFamily: "var(--font-hand), cursive", fontWeight: 700 } as const;

function Movie() {
  return (
    <>
      <rect width="400" height="260" fill="#2E2440" />
      {/* curtains */}
      <path d="M0 0h70c-8 60 -4 140 10 200H0z" fill="#E8577A" />
      <path d="M400 0h-70c8 60 4 140 -10 200h80z" fill="#E8577A" />
      <path d="M0 0h400v22H0z" fill="#C93F63" />
      {/* screen */}
      <rect x="88" y="34" width="224" height="120" rx="8" fill="#FFF6E5" />
      <circle cx="270" cy="62" r="14" fill="#FFD66B" />
      <path d="M88 154l60-52 38 30 34-24 92 46z" fill="#BFE8CF" />
      {/* hero on screen, scrolling her phone */}
      <circle cx="178" cy="98" r="9" fill={INK} />
      <path d="M170 108h16l4 30h-24z" fill="#8E7BEF" />
      <rect x="186" y="112" width="7" height="11" rx="2" fill={INK} />
      {/* audience */}
      {[40, 100, 160, 220, 280, 340].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy={i % 2 ? 214 : 210} r="18" fill="#56496A" />
          <path d={`M${x - 30} 260c0-26 13-36 30-36s30 10 30 36z`} fill="#56496A" />
        </g>
      ))}
      {/* speech bubble */}
      <path d="M222 164h152a12 12 0 0 1 12 12v26a12 12 0 0 1-12 12h-110l-14 14 2-14h-30a12 12 0 0 1-12-12v-26a12 12 0 0 1 12-12z" fill="#FFD66B" />
      <text x="298" y="197" textAnchor="middle" fontSize="22" fill={INK} style={HAND}>
        DO IT NOW!!
      </text>
      {/* popcorn */}
      <path d="M36 196h34l-6 50h-22z" fill="#fff" />
      <path d="M44 196l2 50M58 196l-2 50" stroke="#E8577A" strokeWidth="5" />
      {[40, 50, 60, 66, 45, 56].map((x, i) => (
        <circle key={i} cx={x} cy={i < 4 ? 192 : 184} r="7" fill="#FFF1C2" />
      ))}
    </>
  );
}

function Wins() {
  return (
    <>
      <rect width="400" height="260" fill="#E3EEFF" />
      {/* fast-forward arrows */}
      <path d="M30 100l34 30-34 30zM64 100l34 30-34 30z" fill="#A9C7FF" />
      {/* calendar */}
      <rect x="128" y="40" width="144" height="170" rx="16" fill="#fff" />
      <rect x="128" y="40" width="144" height="44" rx="16" fill="#E8577A" />
      <rect x="128" y="66" width="144" height="18" fill="#E8577A" />
      <circle cx="160" cy="40" r="6" fill={INK} />
      <circle cx="240" cy="40" r="6" fill={INK} />
      <text x="200" y="76" textAnchor="middle" fontSize="24" fill="#fff" style={HAND}>
        December
      </text>
      <text x="200" y="168" textAnchor="middle" fontSize="80" fill={INK} style={HAND}>
        31
      </text>
      <text x="200" y="198" textAnchor="middle" fontSize="18" fill="#7A6D84" style={HAND}>
        2027
      </text>
      {/* trophy */}
      <g transform="translate(300 120)">
        <path d="M8 0h44v26a22 22 0 0 1-44 0z" fill="#FFC93C" />
        <path d="M8 6H0v8a12 12 0 0 0 10 12M52 6h8v8a12 12 0 0 1-10 12" stroke="#FFC93C" strokeWidth="5" fill="none" />
        <rect x="26" y="46" width="8" height="14" fill="#FFC93C" />
        <rect x="14" y="60" width="32" height="10" rx="3" fill="#E0A21F" />
        <text x="30" y="30" textAnchor="middle" fontSize="20" fill="#fff" style={HAND}>
          3
        </text>
      </g>
      {/* heart */}
      <g transform="translate(330 46)">
        <path d="M20 36C-6 18 2 0 14 0c4 0 6 3 6 3s2-3 6-3c12 0 20 18-6 36z" fill="#FF8FB1" />
        <text x="20" y="22" textAnchor="middle" fontSize="16" fill="#fff" style={HAND}>
          3
        </text>
      </g>
      {/* confetti */}
      {[
        [40, 40, "#FF8FB1"],
        [110, 220, "#8E7BEF"],
        [300, 220, "#6CCB94"],
        [370, 140, "#E8577A"],
        [100, 30, "#FFC93C"],
        [290, 20, "#6CCB94"],
      ].map(([x, y, c], i) => (
        <rect key={i} x={x as number} y={y as number} width="10" height="5" rx="2" fill={c as string} transform={`rotate(${i * 35} ${x} ${y})`} />
      ))}
    </>
  );
}

function Leverage() {
  return (
    <>
      <rect width="400" height="260" fill="#E4F6EA" />
      <circle cx="60" cy="50" r="22" fill="#FFD66B" />
      <rect y="212" width="400" height="48" fill="#BFE8CF" />
      {/* fulcrum */}
      <path d="M112 212l22-40 22 40z" fill="#8E7BEF" />
      {/* lever plank tilted: small side down-left, big side up-right */}
      <path d="M40 196L360 120" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      {/* tiny weight: a small heart pushing down */}
      <g transform="translate(36 160)">
        <path d="M16 30C-5 15 2 0 11 0c3 0 5 3 5 3s2-3 5-3c9 0 16 15-5 30z" fill="#E8577A" />
      </g>
      {/* big boulder lifted on the right */}
      <circle cx="320" cy="94" r="42" fill="#A99BC0" />
      <path d="M296 80c8-10 22-12 30-6" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.7" />
      <text x="320" y="102" textAnchor="middle" fontSize="20" fill="#fff" style={HAND}>
        big life
      </text>
      {/* sparkle lines */}
      <path d="M260 52l-10-10M270 40l-2-14M248 64l-14-4" stroke="#FFC93C" strokeWidth="4" strokeLinecap="round" />
      <text x="20" y="244" fontSize="22" fill={INK} style={HAND}>
        one small change
      </text>
    </>
  );
}

function LookBack() {
  return (
    <>
      <rect width="400" height="260" fill="#FFF1C2" />
      {/* polaroids */}
      <g transform="rotate(-8 90 120)">
        <rect x="40" y="60" width="104" height="120" rx="6" fill="#fff" />
        <rect x="50" y="70" width="84" height="80" fill="#BFE8CF" />
        <path d="M58 140l20-26 14 14 14-20 22 32z" fill="#6CCB94" />
        <circle cx="112" cy="86" r="8" fill="#FFD66B" />
        <text x="92" y="172" textAnchor="middle" fontSize="18" fill={INK} style={HAND}>
          proud of
        </text>
      </g>
      <g transform="rotate(5 200 120)">
        <rect x="150" y="48" width="104" height="120" rx="6" fill="#fff" />
        <rect x="160" y="58" width="84" height="80" fill="#FFDBEA" />
        <circle cx="190" cy="94" r="12" fill={INK} />
        <circle cx="216" cy="94" r="12" fill="#56496A" />
        <path d="M172 138c0-18 8-26 18-26s18 8 18 26zM198 138c0-18 8-26 18-26s18 8 18 26z" fill="#E8577A" />
        <path d="M203 74c-6-4-3-10 0-8 3-2 6 4 0 8z" fill="#E8577A" />
        <text x="202" y="160" textAnchor="middle" fontSize="18" fill={INK} style={HAND}>
          new people
        </text>
      </g>
      <g transform="rotate(-4 310 130)">
        <rect x="262" y="66" width="104" height="120" rx="6" fill="#fff" />
        <rect x="272" y="76" width="84" height="80" fill="#D6E8FF" />
        <ellipse cx="314" cy="104" rx="26" ry="14" fill="#A99BC0" />
        <path d="M300 122l-4 10M314 122l-4 10M328 122l-4 10" stroke="#5B8DEF" strokeWidth="3" strokeLinecap="round" />
        <text x="314" y="178" textAnchor="middle" fontSize="18" fill={INK} style={HAND}>
          not to plan
        </text>
      </g>
      {/* tape */}
      <rect x="76" y="50" width="34" height="12" fill="#E9E0FF" opacity="0.9" transform="rotate(-14 93 56)" />
      <rect x="186" y="40" width="34" height="12" fill="#FFDECD" opacity="0.9" transform="rotate(6 203 46)" />
      <rect x="298" y="58" width="34" height="12" fill="#D2F2DE" opacity="0.9" transform="rotate(-6 315 64)" />
      <text x="200" y="236" textAnchor="middle" fontSize="28" fill={INK} style={HAND}>
        2026, in pictures
      </text>
    </>
  );
}

function Why() {
  const steps = [
    [56, 64],
    [106, 96],
    [156, 128],
    [206, 160],
    [256, 192],
  ];
  return (
    <>
      <rect width="400" height="260" fill="#E9E0FF" />
      {/* path of five whys going down */}
      <path d={`M${steps.map(([x, y]) => `${x} ${y}`).join(" L")}`} stroke="#C4B3F5" strokeWidth="6" strokeDasharray="2 12" strokeLinecap="round" fill="none" />
      {steps.map(([x, y], i) => (
        <g key={i}>
          <rect x={x - 34} y={y - 18} width="68" height="32" rx="16" fill="#fff" />
          <text x={x} y={y + 6} textAnchor="middle" fontSize="22" fill={INK} style={HAND}>
            why?
          </text>
        </g>
      ))}
      {/* glowing heart at the bottom: the real reason */}
      <circle cx="344" cy="196" r="44" fill="#FFF1C2" opacity="0.9" />
      <circle cx="344" cy="196" r="30" fill="#FFE59A" />
      <path d="M344 220c-32-19-23-42-10-42 6 0 10 6 10 6s4-6 10-6c13 0 22 23-10 42z" fill="#E8577A" />
      <text x="20" y="240" fontSize="20" fill={INK} style={HAND}>
        dig past the pressure…
      </text>
      <text x="388" y="32" textAnchor="end" fontSize="20" fill="#7A6D84" style={HAND}>
        …to what truly moves you
      </text>
    </>
  );
}

const ART: Record<QuestionKey, () => React.ReactElement> = { movie: Movie, wins: Wins, leverage: Leverage, lookback: LookBack, why: Why };

export function QuestionArt({ question, className }: { question: QuestionKey; className?: string }) {
  const Art = ART[question];
  return (
    <svg viewBox="0 0 400 260" role="img" aria-hidden className={className}>
      <Art />
    </svg>
  );
}
