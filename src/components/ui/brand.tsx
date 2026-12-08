import Link from "next/link";
import { ROUTES } from "@/lib/routes";

export function Brand({ compact }: { compact?: boolean }) {
  return (
    <Link
      href={ROUTES.home}
      className={compact ? "brand brand-compact" : "brand"}
      prefetch={false}
      aria-label="VayNhanh24, trang chủ"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- Local cropped brand logo asset. */}
      <img src="/brand/vaynhanh24-logo.webp" alt="VayNhanh24" width={560} height={127} />
    </Link>
  );
}
