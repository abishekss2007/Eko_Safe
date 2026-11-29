import { Wind } from "lucide-react";

/** The EkoSafe logo tile; decorative, so links that use it carry their own label. */
export function BrandMark({ size = 20, className = "h-9 w-9" }: { size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`grid place-items-center rounded-xl bg-gradient-to-br from-iris-light to-iris text-snow ${className}`}
    >
      <Wind size={size} />
    </span>
  );
}
