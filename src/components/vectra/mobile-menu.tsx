"use client";

import { Suspense, useEffect, useRef, type MouseEvent } from "react";
import { ROBLOX_GAME_URL } from "@/content/site";
import { NavLinks, NavLinksView } from "./nav-links";

/**
 * Menu mobile com <details>: abre e fecha sem JavaScript e funciona por teclado.
 * Com JS, fecha ao escolher um link e com a tecla Esc.
 */
export function MobileMenu() {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const el = ref.current;
      if (event.key === "Escape" && el?.open) {
        el.open = false;
        el.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const closeOnLink = (event: MouseEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest("a") && ref.current) ref.current.open = false;
  };

  return (
    <details ref={ref} className="group md:hidden">
      <summary
        className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center border border-line-strong text-fg [&::-webkit-details-marker]:hidden"
        aria-label="Menu"
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" className="group-open:hidden">
          <path d="M2 5h14M2 9h14M2 13h14" stroke="currentColor" strokeWidth="1.5" />
        </svg>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" className="hidden group-open:block">
          <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </summary>
      <nav
        aria-label="Menu principal (mobile)"
        onClick={closeOnLink}
        className="absolute inset-x-0 top-full border-b border-line bg-bg px-5 pb-6 pt-2 shadow-2xl"
      >
        <Suspense fallback={<NavLinksView layout="column" pathname={null} />}>
          <NavLinks layout="column" />
        </Suspense>
        <a
          href={ROBLOX_GAME_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 flex min-h-12 items-center justify-center bg-accent text-sm font-semibold text-accent-ink"
        >
          Jogar no Roblox<span className="sr-only"> (abre em nova aba)</span>
        </a>
      </nav>
    </details>
  );
}
