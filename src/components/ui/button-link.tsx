import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 px-5 text-sm font-semibold tracking-wide transition-colors duration-200";
const variants: Record<Variant, string> = {
  primary: "bg-accent text-accent-ink hover:bg-[#ff9d47]",
  secondary: "border border-line-strong text-fg hover:border-fg-muted hover:bg-surface-2",
  ghost: "text-fg-muted hover:text-fg",
};

interface Props extends Omit<ComponentProps<typeof Link>, "className"> {
  variant?: Variant;
  className?: string;
  children: ReactNode;
  external?: boolean;
}

export function ButtonLink({ variant = "primary", className = "", external, children, ...props }: Props) {
  const cls = `${base} ${variants[variant]} ${className}`;
  if (external) {
    return (
      <a href={String(props.href)} className={cls} target="_blank" rel="noopener noreferrer">
        {children}
        <span className="sr-only"> (abre em nova aba)</span>
        <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path d="M3 9l6-6M4 3h5v5" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </a>
    );
  }
  return (
    <Link className={cls} {...props}>
      {children}
    </Link>
  );
}
