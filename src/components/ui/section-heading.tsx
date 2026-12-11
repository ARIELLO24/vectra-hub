import type { ReactNode } from "react";

interface Props {
  eyebrow: string;
  title: string;
  id?: string;
  as?: "h1" | "h2";
  action?: ReactNode;
  children?: ReactNode;
}

export function SectionHeading({ eyebrow, title, id, as: Tag = "h2", action, children }: Props) {
  return (
    <div className="flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-3">
        <p className="eyebrow">{eyebrow}</p>
        <Tag
          id={id}
          className={
            Tag === "h1"
              ? "text-4xl font-bold uppercase tracking-tight text-fg sm:text-5xl"
              : "text-2xl font-bold uppercase tracking-tight text-fg sm:text-3xl"
          }
        >
          {title}
        </Tag>
        {children ? <div className="max-w-2xl text-fg-muted">{children}</div> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
