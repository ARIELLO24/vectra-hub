import { PlayerAvatar } from "@/components/vectra/player-avatar";
import { RankBadge } from "@/components/vectra/rank-badge";
import { levelFromXp, MAX_LEVEL, mapName, queueName, rankFromPoints, weaponName } from "@/lib/game/rules";
import { formatDate, formatDateShort, formatDecimal, formatInt, formatPercent } from "@/lib/format";
import type { MatchRecord, PublicPlayer, StatBlock } from "@/types/vectra";
import { combineBlocks, derivedStats, topWeapons } from "../derived";

interface Props {
  player: PublicPlayer;
  isDemo: boolean;
}

export function PlayerProfile({ player, isDemo }: Props) {
  const level = levelFromXp(player.xp);
  const progress = level.required > 0 ? level.current / level.required : 1;

  return (
    <article aria-labelledby="player-name">
      {/* Cabeçalho */}
      <header className="grid gap-8 border-b border-line pb-10 md:grid-cols-12 md:items-end">
        <div className="flex items-center gap-5 md:col-span-7">
          <PlayerAvatar name={player.displayName} avatarUrl={player.avatarUrl} size={88} />
          <div className="min-w-0">
            <p className="eyebrow">Perfil do jogador{isDemo ? " · demonstração" : ""}</p>
            <h1 id="player-name" className="mt-2 truncate text-4xl font-black uppercase tracking-tight sm:text-5xl">
              {player.displayName}
            </h1>
            <p className="mt-1 truncate font-mono text-sm text-fg-subtle">@{player.username}</p>
          </div>
        </div>
        <div className="md:col-span-5">
          <div className="flex items-baseline justify-between gap-4">
            <p className="text-2xl font-bold">
              Nível {level.level}
              {level.level === MAX_LEVEL ? <span className="ml-2 text-sm font-normal text-accent">máximo</span> : null}
            </p>
            {level.required > 0 ? (
              <p className="font-mono text-xs text-fg-muted">
                {formatInt(level.current)} / {formatInt(level.required)} XP
              </p>
            ) : null}
          </div>
          <div
            role="progressbar"
            aria-label={`Progresso para o nível ${Math.min(level.level + 1, MAX_LEVEL)}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            className="mt-3 h-1.5 w-full bg-surface-2"
          >
            <div className="h-full bg-accent" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          <p className="mt-3 font-mono text-xs text-fg-subtle">
            {formatInt(player.xp)} XP total
            {player.lastSeen ? ` · visto por último em ${formatDate(player.lastSeen)}` : ""}
          </p>
        </div>
      </header>

      <div className="mt-12 grid gap-16 lg:grid-cols-12 lg:gap-12">
        <div className="flex flex-col gap-16 lg:col-span-7">
          <StatsComparison pvp={player.pvp} bots={player.bots} />
          <MatchHistory history={player.history} />
        </div>
        <div className="flex flex-col gap-16 lg:col-span-5">
          <RankedPanel player={player} />
          <WeaponBreakdown block={combineBlocks(player.pvp, player.bots)} />
        </div>
      </div>
    </article>
  );
}

function SubHeading({ id, eyebrow, title }: { id: string; eyebrow: string; title: string }) {
  return (
    <div className="border-b border-line pb-4">
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={id} className="mt-2 text-xl font-bold uppercase tracking-tight">
        {title}
      </h2>
    </div>
  );
}

function StatsComparison({ pvp, bots }: { pvp: StatBlock; bots: StatBlock }) {
  const a = derivedStats(pvp);
  const b = derivedStats(bots);
  const rows: { label: string; pvp: string; bots: string }[] = [
    { label: "Partidas", pvp: formatInt(pvp.matches), bots: formatInt(bots.matches) },
    { label: "Taxa de vitória", pvp: formatPercent(a.winRate), bots: formatPercent(b.winRate) },
    { label: "Abates", pvp: formatInt(pvp.kills), bots: formatInt(bots.kills) },
    { label: "K/D", pvp: formatDecimal(a.kd), bots: formatDecimal(b.kd) },
    { label: "Abates com headshot", pvp: formatPercent(a.headshotRate), bots: formatPercent(b.headshotRate) },
    { label: "Precisão", pvp: formatPercent(a.accuracy), bots: formatPercent(b.accuracy) },
    {
      label: "Dano por partida",
      pvp: a.damagePerMatch === null ? "—" : formatInt(Math.round(a.damagePerMatch)),
      bots: b.damagePerMatch === null ? "—" : formatInt(Math.round(b.damagePerMatch)),
    },
  ];
  return (
    <section aria-labelledby="estatisticas">
      <SubHeading id="estatisticas" eyebrow="Separadas por tipo de partida" title="Estatísticas" />
      <table className="w-full text-left">
        <caption className="sr-only">Estatísticas em partidas PvP e contra bots</caption>
        <thead>
          <tr className="font-mono text-xs uppercase tracking-wider text-fg-subtle">
            <th scope="col" className="py-3 font-normal">
              <span className="sr-only">Estatística</span>
            </th>
            <th scope="col" className="w-24 py-3 text-right font-normal sm:w-32">
              PvP
            </th>
            <th scope="col" className="w-24 py-3 text-right font-normal sm:w-32">
              Bots
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-t border-line">
              <th scope="row" className="py-3 font-normal text-fg-muted">
                {row.label}
              </th>
              <td className="py-3 text-right font-mono font-semibold tabular-nums">{row.pvp}</td>
              <td className="py-3 text-right font-mono tabular-nums text-fg-muted">{row.bots}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function RankedPanel({ player }: { player: PublicPlayer }) {
  const { ranked } = player;
  return (
    <section aria-labelledby="competitivo">
      <SubHeading id="competitivo" eyebrow="Ranque" title="Competitivo" />
      {ranked.matches === 0 ? (
        <p className="py-6 text-fg-muted">Ainda sem partidas competitivas.</p>
      ) : (
        <div className="py-6">
          <RankBadge points={ranked.points} size="lg" />
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5">
            <div>
              <dt className="eyebrow">Pontos</dt>
              <dd className="mt-1 text-2xl font-bold tabular-nums">{formatInt(ranked.points)}</dd>
            </div>
            <div>
              <dt className="eyebrow">Pico</dt>
              <dd className="mt-1 text-2xl font-bold tabular-nums">
                {formatInt(ranked.peak)}
                <span className="ml-2 align-middle font-mono text-xs font-normal text-fg-subtle">
                  {rankFromPoints(ranked.peak).label}
                </span>
              </dd>
            </div>
            <div>
              <dt className="eyebrow">Vitórias / derrotas</dt>
              <dd className="mt-1 font-mono tabular-nums">
                <span className="text-win">{formatInt(ranked.wins)}V</span>
                <span className="text-fg-subtle"> · </span>
                <span className="text-loss">{formatInt(ranked.losses)}D</span>
              </dd>
            </div>
            <div>
              <dt className="eyebrow">Partidas</dt>
              <dd className="mt-1 font-mono tabular-nums">{formatInt(ranked.matches)}</dd>
            </div>
          </dl>
        </div>
      )}
    </section>
  );
}

function WeaponBreakdown({ block }: { block: StatBlock }) {
  const weapons = topWeapons(block, 5);
  const max = weapons[0]?.kills ?? 0;
  return (
    <section aria-labelledby="armas">
      <SubHeading id="armas" eyebrow="Abates por arma" title="Armas favoritas" />
      {weapons.length === 0 ? (
        <p className="py-6 text-fg-muted">Nenhum abate registrado ainda.</p>
      ) : (
        <ol className="flex flex-col gap-4 py-6">
          {weapons.map((w) => (
            <li key={w.id}>
              <div className="flex items-baseline justify-between gap-4 text-sm">
                <span className="font-semibold">{weaponName(w.id)}</span>
                <span className="font-mono tabular-nums text-fg-muted">{formatInt(w.kills)}</span>
              </div>
              <div aria-hidden="true" className="mt-2 h-1 bg-surface-2">
                <div className="h-full bg-fg-muted" style={{ width: `${Math.max(4, Math.round((w.kills / max) * 100))}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

const RESULT_LABEL: Record<MatchRecord["result"], string> = { win: "Vitória", loss: "Derrota", none: "Sem vencedor" };
const RESULT_CLS: Record<MatchRecord["result"], string> = { win: "text-win", loss: "text-loss", none: "text-fg-muted" };

function MatchHistory({ history }: { history: MatchRecord[] }) {
  return (
    <section aria-labelledby="partidas">
      <SubHeading id="partidas" eyebrow={history.length > 0 ? `Últimas ${history.length}` : "Histórico"} title="Partidas recentes" />
      {history.length === 0 ? (
        <p className="py-6 text-fg-muted">Nenhuma partida no histórico.</p>
      ) : (
        <ol className="divide-y divide-line">
          {history.map((match) => (
            <li
              key={match.playedAt}
              className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-x-4 gap-y-1 py-4 sm:grid-cols-[6.5rem_1fr_6rem_auto]"
            >
              <span className={`font-semibold uppercase tracking-wide ${RESULT_CLS[match.result]}`}>
                {RESULT_LABEL[match.result]}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">
                  {queueName(match.queue)}
                  {match.vsBots ? <span className="ml-2 font-mono text-xs font-normal text-fg-subtle">com bots</span> : null}
                </span>
                <span className="block font-mono text-xs text-fg-subtle">
                  {mapName(match.map)} · {formatDateShort(match.playedAt)}
                </span>
              </span>
              <span className="hidden text-right font-mono text-sm tabular-nums text-fg-muted sm:block">
                {match.score[0]}–{match.score[1]}
              </span>
              <span className="text-right font-mono text-sm tabular-nums">
                {match.kills}/{match.deaths}
                {match.mvp ? <span className="ml-2 text-xs text-accent">MVP</span> : null}
                {match.rankDelta !== null ? (
                  <span className={`block text-xs ${match.rankDelta >= 0 ? "text-win" : "text-loss"}`}>
                    {match.rankDelta >= 0 ? "+" : "−"}
                    {Math.abs(match.rankDelta)} pts
                  </span>
                ) : null}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function PlayerProfileSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="flex items-center gap-5 border-b border-line pb-10">
        <div className="skeleton size-22" />
        <div className="flex flex-col gap-3">
          <div className="skeleton h-3 w-32" />
          <div className="skeleton h-10 w-56" />
        </div>
      </div>
      <div className="mt-12 grid gap-12 lg:grid-cols-12">
        <div className="skeleton h-80 lg:col-span-7" />
        <div className="skeleton h-80 lg:col-span-5" />
      </div>
      <span className="sr-only">Carregando perfil…</span>
    </div>
  );
}
