"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const NAV_ITEMS = [
  { href: "/leaderboard", label: "Ranking" },
  { href: "/matches", label: "Partidas" },
  { href: "/updates", label: "Atualizações" },
] as const;

type Layout = "row" | "column";

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Lista de links sem hooks: usada como fallback estático (prerender) e pela versão com estado ativo. */
export function NavLinksView({ layout, pathname }: { layout: Layout; pathname: string | null }) {
  return (
    <ul className={layout === "row" ? "flex items-center gap-1" : "flex flex-col"}>
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={
                layout === "row"
                  ? `inline-flex min-h-11 items-center px-3 text-sm font-medium transition-colors ${active ? "text-fg" : "text-fg-muted hover:text-fg"}`
                  : `flex min-h-12 items-center border-b border-line px-1 text-base font-medium ${active ? "text-accent" : "text-fg"}`
              }
            >
              {item.label}
              {active && layout === "row" ? (
                <span aria-hidden="true" className="ml-2 size-1.5 rotate-45 bg-accent" />
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Versão com estado ativo (aria-current). Deve ficar dentro de <Suspense> (usePathname é dado de runtime). */
export function NavLinks({ layout }: { layout: Layout }) {
  const pathname = usePathname();
  return <NavLinksView layout={layout} pathname={pathname} />;
}
