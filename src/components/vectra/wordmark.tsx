import Link from "next/link";

export function Wordmark() {
  return (
    <Link href="/" className="group inline-flex items-baseline gap-2" aria-label="Vectra Hub, página inicial">
      <span className="text-xl font-black italic tracking-tight text-fg">
        VECTR<span className="text-accent">A</span>
      </span>
      <span className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-fg-muted group-hover:text-fg">
        Hub
      </span>
    </Link>
  );
}
