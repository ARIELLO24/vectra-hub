import { Suspense } from "react";
import { ROBLOX_GAME_URL } from "@/content/site";
import { MobileMenu } from "./mobile-menu";
import { NavLinks, NavLinksView } from "./nav-links";
import { Wordmark } from "./wordmark";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/95 backdrop-blur-sm">
      <div className="container-page relative flex h-16 items-center justify-between gap-6">
        <Wordmark />
        <nav aria-label="Menu principal" className="hidden md:block">
          <Suspense fallback={<NavLinksView layout="row" pathname={null} />}>
            <NavLinks layout="row" />
          </Suspense>
        </nav>
        <a
          href={ROBLOX_GAME_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden min-h-10 items-center bg-accent px-4 text-sm font-semibold text-accent-ink transition-colors hover:bg-[#ff9d47] md:inline-flex"
        >
          Jogar no Roblox<span className="sr-only"> (abre em nova aba)</span>
        </a>
        <MobileMenu />
      </div>
    </header>
  );
}
