import { useId } from "react";
import type { Silhouette } from "@/lib/demo-content";
import { cn } from "@/lib/utils";

/**
 * Placeholder artwork for demo products that have no photograph yet: a dress
 * on a boutique dress form, tinted in the product colour. It is always
 * labelled so nobody mistakes it for real product photography.
 */

const BODY: Record<Silhouette, string> = {
  bodycon:
    "M72 58 Q100 50 128 58 L131 84 Q125 108 123 128 Q133 160 131 205 Q128 245 121 268 L79 268 Q72 245 69 205 Q67 160 77 128 Q75 108 69 84 Z",
  "a-line":
    "M72 58 Q100 50 128 58 L131 84 Q125 108 122 126 Q140 170 160 262 Q100 274 40 262 Q60 170 78 126 Q75 108 69 84 Z",
  maxi:
    "M72 58 Q100 50 128 58 L131 84 Q125 108 123 128 Q132 170 136 230 Q140 270 146 292 Q100 300 54 292 Q60 270 64 230 Q68 170 77 128 Q75 108 69 84 Z",
  mini:
    "M72 58 Q100 50 128 58 L131 84 Q125 108 123 128 Q132 150 140 190 Q100 198 60 190 Q68 150 77 128 Q75 108 69 84 Z",
  wrap:
    "M72 58 Q100 50 128 58 L131 84 Q125 108 123 128 Q136 175 146 250 Q118 262 92 258 Q70 256 56 248 Q64 175 77 128 Q75 108 69 84 Z",
  "two-piece":
    "M72 58 Q100 50 128 58 L131 84 Q126 104 124 118 L76 118 Q74 104 69 84 Z M77 128 L123 128 Q130 170 134 250 Q100 258 66 250 Q70 170 77 128 Z",
};

const SLEEVES: Partial<Record<Silhouette, string>> = {
  bodycon: "M72 58 L62 64 L52 178 L60 181 L74 96 Z M128 58 L138 64 L148 178 L140 181 L126 96 Z",
  maxi: "M72 58 L64 62 L58 110 L66 112 L74 86 Z M128 58 L136 62 L142 110 L134 112 L126 86 Z",
  wrap: "M72 58 L60 66 L54 120 L62 122 L74 90 Z M128 58 L140 66 L146 120 L138 122 L126 90 Z",
};

function isDark(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b < 110;
}

export function DressArt({
  colour,
  silhouette,
  background,
  label = "Illustration · photo coming soon",
  className,
}: {
  colour: string;
  silhouette: Silhouette;
  background?: string;
  label?: string | null;
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  const bg = background ?? "#ede2d3";
  const darkBg = isDark(bg);
  return (
    <div className={cn("relative h-full w-full overflow-hidden", className)} style={{ background: bg }}>
      <svg viewBox="0 0 200 300" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid meet" aria-hidden>
        <defs>
          <radialGradient id={`light-${id}`} cx="50%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fff" stopOpacity={darkBg ? 0.16 : 0.55} />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`sheen-${id}`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#000" stopOpacity="0.22" />
            <stop offset="45%" stopColor="#fff" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#000" stopOpacity="0.28" />
          </linearGradient>
        </defs>
        <rect width="200" height="300" fill={`url(#light-${id})`} />
        <ellipse cx="100" cy="292" rx="58" ry="4" fill="#000" opacity="0.08" />
        {/* dress form stand */}
        <circle cx="100" cy="30" r="6" fill="#c6a15b" />
        <rect x="95" y="35" width="10" height="18" rx="3" fill="#c6a15b" opacity="0.85" />
        <g>
          {SLEEVES[silhouette] && <path d={SLEEVES[silhouette]} fill={colour} opacity="0.92" />}
          <path d={BODY[silhouette]} fill={colour} />
          <path d={BODY[silhouette]} fill={`url(#sheen-${id})`} />
          {silhouette === "bodycon" &&
            [140, 158, 176, 194, 212, 230, 248].map((y) => (
              <path key={y} d={`M${76 - (y - 140) / 40} ${y} Q100 ${y + 6} ${124 + (y - 140) / 40} ${y}`} stroke="#fff" strokeOpacity="0.18" strokeWidth="1.2" fill="none" />
            ))}
          {silhouette === "wrap" && <path d="M86 60 L118 128" stroke="#000" strokeOpacity="0.18" strokeWidth="1.4" />}
        </g>
      </svg>
      {label && (
        <span
          className={cn(
            "absolute bottom-2 left-2 rounded-full px-2 py-0.5 text-[10px] tracking-wide",
            darkBg ? "bg-white/15 text-white/80" : "bg-white/70 text-charcoal/70",
          )}
        >
          {label}
        </span>
      )}
    </div>
  );
}
