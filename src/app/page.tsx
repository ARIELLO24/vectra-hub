import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/button-link";
import { SectionHeading } from "@/components/ui/section-heading";
import { CURRENT_SEASON, GAME_MODES, ROBLOX_GAME_URL } from "@/content/site";
import { OverviewStats, OverviewStatsSkeleton } from "@/features/home/overview-stats";
import { BOARD_META } from "@/features/leaderboard/board-meta";
import { TopPlayers, TopPlayersSkeleton } from "@/features/leaderboard/components/top-players";
import { DEFAULT_BOARD } from "@/types/vectra";
import { PublishedUpdates, UpdateListSkeleton } from "@/features/updates/published-updates";
import { formatDate } from "@/lib/format";

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section aria-labelledby="hero-title" className="relative overflow-hidden border-b border-line">
        <div className="absolute inset-0">
          <Image
            src="/images/vectra-banner.png"
            alt=""
            fill
            preload
            fetchPriority="high"
            sizes="100vw"
            className="object-cover object-[70%_30%] opacity-70"
          />
          {/* Gradiente funcional: garante contraste do texto sobre a arte. */}
          <div className="absolute inset-0 bg-gradient-to-r from-bg via-bg/90 to-bg/10 lg:via-bg/75" />
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-bg to-transparent" />
        </div>

        <div className="container-page relative grid min-h-[34rem] content-center py-20 lg:min-h-[40rem] lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="eyebrow animate-rise">
              FPS tático · Roblox · {CURRENT_SEASON.name}: {CURRENT_SEASON.subtitle}
            </p>
            <h1
              id="hero-title"
              className="animate-rise delay-1 mt-6 text-5xl font-black uppercase leading-[0.92] tracking-tight sm:text-7xl"
            >
              Plante.
              <br />
              Defenda.
              <br />
              <span className="text-accent">Suba no ranking.</span>
            </h1>
            <p className="animate-rise delay-2 mt-6 max-w-xl text-lg text-fg-muted">
              Ataque contra defesa, dois sites e uma bomba. Veja quem lidera o VECTRA, acompanhe suas estatísticas e
              as novidades de cada atualização.
            </p>
            <div className="animate-rise delay-3 mt-10 flex flex-wrap gap-3">
              <ButtonLink href={ROBLOX_GAME_URL} external>
                Jogar no Roblox
              </ButtonLink>
              <ButtonLink href="/leaderboard" variant="secondary">
                Ver ranking
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      {/* Números */}
      <section aria-labelledby="numeros" className="border-b border-line">
        <h2 id="numeros" className="sr-only">
          Números do VECTRA
        </h2>
        <div className="container-page grid grid-cols-2 gap-x-6 lg:grid-cols-4 lg:gap-x-0">
          <Suspense fallback={<OverviewStatsSkeleton />}>
            <OverviewStats />
          </Suspense>
          <div className="flex flex-col gap-2 py-6 sm:py-8 lg:border-l lg:border-line lg:pl-8">
            <p className="eyebrow">Temporada atual</p>
            <p className="text-2xl font-bold uppercase">{CURRENT_SEASON.subtitle}</p>
            <p className="text-sm text-fg-muted">até {formatDate(CURRENT_SEASON.endsAt)}</p>
          </div>
        </div>
      </section>

      <div className="container-page mt-20 grid gap-20 lg:grid-cols-12 lg:gap-12">
        {/* Top 5 */}
        <section aria-labelledby="top-ranking" className="lg:col-span-7">
          <SectionHeading
            eyebrow={`Ranking ${BOARD_META[DEFAULT_BOARD].label.toLowerCase()}`}
            title="Top 5"
            id="top-ranking"
            action={
              <Link href="/leaderboard" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:underline">
                Ranking completo →
              </Link>
            }
          />
          <Suspense fallback={<TopPlayersSkeleton />}>
            <TopPlayers />
          </Suspense>
        </section>

        {/* Modos */}
        <section aria-labelledby="modos" className="lg:col-span-5">
          <SectionHeading eyebrow="Modos de jogo" title="Escolha a fila" id="modos" />
          <ol className="divide-y divide-line">
            {GAME_MODES.map((mode, index) => (
              <li key={mode.id} className="grid grid-cols-[2.5rem_1fr] gap-x-2 py-5">
                <span className="font-mono text-sm text-fg-subtle">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="font-semibold uppercase tracking-wide">{mode.name}</h3>
                  <p className="mt-1 text-sm text-fg-muted">{mode.summary}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* Novidades */}
      <section aria-labelledby="novidades" className="container-page mt-24">
        <SectionHeading
          eyebrow="Atualizações"
          title="Novidades"
          id="novidades"
          action={
            <Link href="/updates" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:underline">
              Todas as atualizações →
            </Link>
          }
        />
        <Suspense fallback={<UpdateListSkeleton />}>
          <PublishedUpdates limit={3} />
        </Suspense>
      </section>

      {/* Chamada final */}
      <section aria-labelledby="cta" className="container-page mt-24">
        <div className="grid overflow-hidden border border-line bg-surface md:grid-cols-12">
          <div className="flex flex-col justify-center gap-6 p-8 sm:p-12 md:col-span-7">
            <p className="eyebrow">Teclado e mouse · toque · controle</p>
            <h2 id="cta" className="text-3xl font-black uppercase tracking-tight sm:text-4xl">
              Sua próxima rodada começa em 4 segundos.
            </h2>
            <p className="max-w-md text-fg-muted">
              Aperte JOGAR, escolha o modo e entre. Se faltar gente, bots completam os times até alguém chegar.
            </p>
            <div>
              <ButtonLink href={ROBLOX_GAME_URL} external>
                Jogar no Roblox
              </ButtonLink>
            </div>
          </div>
          <div className="relative min-h-64 md:col-span-5">
            <Image
              src="/images/vectra-operador.png"
              alt="Operador do VECTRA segurando um rifle em frente a um galpão industrial"
              fill
              sizes="(min-width: 768px) 40vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>
    </>
  );
}
