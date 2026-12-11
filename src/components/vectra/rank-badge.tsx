import { rankFromPoints } from "@/lib/game/rules";

/** Elo do Competitivo com a cor do jogo. O nome sempre aparece em texto: a cor não é a única pista. */
export function RankBadge({ points, size = "sm" }: { points: number; size?: "sm" | "lg" }) {
  const rank = rankFromPoints(points);
  return (
    <span
      className={`inline-flex items-center gap-2 font-mono uppercase tracking-wider text-fg ${size === "lg" ? "text-base" : "text-xs"}`}
    >
      <span
        aria-hidden="true"
        className={size === "lg" ? "size-3 rotate-45" : "size-2 rotate-45"}
        style={{ background: rank.tier.color }}
      />
      {rank.label}
    </span>
  );
}
