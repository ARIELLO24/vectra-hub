import Link from "next/link";
import { ROBLOX_GAME_URL, SITE } from "@/content/site";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="container-page grid gap-10 py-12 md:grid-cols-12">
        <div className="md:col-span-6">
          <p className="text-lg font-black italic tracking-tight">
            VECTR<span className="text-accent">A</span> <span className="font-mono text-xs not-italic text-fg-muted">HUB</span>
          </p>
          <p className="mt-3 max-w-sm text-sm text-fg-muted">
            Site oficial do VECTRA, FPS tático por rodadas no Roblox. Projeto independente, sem vínculo com a Roblox
            Corporation.
          </p>
        </div>
        <nav aria-label="Rodapé" className="md:col-span-6">
          <ul className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
            <li>
              <Link className="inline-flex min-h-11 items-center text-fg-muted hover:text-fg" href="/leaderboard">
                Ranking
              </Link>
            </li>
            <li>
              <Link className="inline-flex min-h-11 items-center text-fg-muted hover:text-fg" href="/updates">
                Atualizações
              </Link>
            </li>
            <li>
              <a
                className="inline-flex min-h-11 items-center text-fg-muted hover:text-fg"
                href={ROBLOX_GAME_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                Jogo no Roblox<span className="sr-only"> (abre em nova aba)</span>
              </a>
            </li>
          </ul>
        </nav>
        <p className="font-mono text-xs text-fg-subtle md:col-span-12">
          {SITE.name} · Roblox é uma marca da Roblox Corporation.
        </p>
      </div>
    </footer>
  );
}
