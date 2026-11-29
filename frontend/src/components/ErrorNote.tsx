import type { ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** Extra classes, e.g. spacing or `p-4` for a roomier note. */
  className?: string;
}

/** An error message announced to screen readers as soon as it appears. */
export function ErrorNote({ children, className = "p-3" }: Props) {
  return (
    <p role="alert" className={`rounded-2xl bg-red-50 text-red-900 ${className}`}>
      {children}
    </p>
  );
}
