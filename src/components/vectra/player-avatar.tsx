import Image from "next/image";

interface Props {
  name: string;
  avatarUrl: string | null;
  size?: number;
}

/**
 * Avatar do jogador. Sem URL (dados de demonstração ou avatar indisponível), mostra as iniciais:
 * nunca usamos foto de outra pessoa como substituto.
 */
export function PlayerAvatar({ name, avatarUrl, size = 36 }: Props) {
  if (avatarUrl) {
    return (
      <Image
        src={avatarUrl}
        alt=""
        width={size}
        height={size}
        className="shrink-0 bg-surface-2"
        style={{ width: size, height: size }}
      />
    );
  }
  const initials = name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center border border-line-strong bg-surface-2 font-mono font-semibold text-fg-muted"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
    >
      {initials}
    </span>
  );
}
