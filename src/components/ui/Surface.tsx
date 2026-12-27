import type { ReactNode } from "react";

/** Every card in the app: one corner, one shadow, one inner margin. */
export function Surface({
  children,
  className = "p-5",
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "li" | "article";
}) {
  return (
    <Tag className={`surface-card rounded-2xl ${className}`}>{children}</Tag>
  );
}

export function SectionHead({
  title,
  sub,
  action,
}: {
  title: string;
  sub?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-lg font-semibold leading-snug">{title}</h2>
        {sub && <p className="text-sm text-[var(--color-deep)]/75">{sub}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** Class for the small text buttons and links beside a heading. */
export const textAction =
  "-my-2.5 -mr-2 inline-flex min-h-11 cursor-pointer items-center px-2 text-sm font-semibold text-[#21669f]";
