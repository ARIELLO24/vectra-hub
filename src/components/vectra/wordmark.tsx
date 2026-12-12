import Link from "next/link";

// O nome acessível começa pelo texto visível ("VECTRA Hub"), para quem usa controle por voz
// conseguir clicar dizendo o que vê. O espaço entre os spans não aparece (flex), mas entra no texto.
export function Wordmark() {
  return (
    <Link href="/" className="group inline-flex items-baseline gap-2" aria-label="VECTRA Hub, página inicial">
      <span className="text-xl font-black italic tracking-tight text-fg">
        VECTR<span className="text-accent">A</span>
      </span>{" "}
      <span className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-fg-muted group-hover:text-fg">
        Hub
      </span>
    </Link>
  );
}
