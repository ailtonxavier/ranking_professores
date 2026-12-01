import { getScoreTheme } from "@/lib/format";

interface ScoreRingProps {
  score: number;
  max?: number;
  size?: number;
}

export function ScoreRing({ score, max = 1000, size = 60 }: ScoreRingProps) {
  const strokeWidth = 4.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(1, Math.max(0, score / max));
  const offset = circumference * (1 - pct);
  const theme = getScoreTheme(score);

  return (
    <div
      className="relative inline-flex flex-col items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={theme.stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute flex flex-col items-center leading-none">
        <span className={`text-xs font-extrabold tabular-nums ${theme.text}`}>
          {(score / 100).toFixed(2)}
        </span>
        <span className="mt-0.5 text-[9px] font-medium tabular-nums text-slate-400">
          {score.toFixed(2)}
        </span>
      </div>
    </div>
  );
}
