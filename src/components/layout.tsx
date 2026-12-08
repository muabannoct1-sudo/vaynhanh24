import Link from "next/link";
import { ArrowLeft, LogOut, Zap } from "lucide-react";
import type { ReactNode } from "react";
import { signOut } from "@/app/auth-actions";
import { leaveLookup } from "@/app/customer-actions";

export function Brand({ compact }: { compact?: boolean }) {
  if (compact) {
    return (
      <Link href="/" className="brand-compact" prefetch={false} aria-label="VayNhanh24, trang chủ">
        VayNhanh<span>24</span>
      </Link>
    );
  }
  return (
    <Link href="/" className="brand" prefetch={false} aria-label="VayNhanh24, trang chủ">
      <span className="brand-icon" aria-hidden="true">
        <Zap size={20} strokeWidth={2.5} fill="currentColor" />
      </span>
      <span className="brand-text">
        <span className="brand-name">VayNhanh<span>24</span></span>
        <span className="brand-tagline">Tài chính thông minh 24/7</span>
      </span>
    </Link>
  );
}

export function SignOut({ staff }: { staff?: boolean }) {
  return (
    <form action={staff ? signOut : leaveLookup}>
      {staff && <input type="hidden" name="staff" value="1" />}
      <button className="header-button">
        <LogOut size={13} />
        <span>{staff ? "Đăng xuất" : "Thoát"}</span>
      </button>
    </form>
  );
}

export function PageShell({
  children,
  title,
  eyebrow,
  subtitle,
  badge,
  back,
  staff,
  logout,
}: {
  children: ReactNode;
  title: string;
  eyebrow?: string;
  subtitle?: string;
  badge?: string;
  back?: string;
  staff?: boolean;
  logout?: boolean | "staff";
}) {
  return (
    <div className={staff ? "page wide" : "page"}>
      <header className="hero compact">
        <div className="hero-inner">
          <div className="topbar">
            {back ? (
              <Link className="back-link" href={back} prefetch={false}>
                <ArrowLeft size={13} />
                <span>Quay lại</span>
              </Link>
            ) : logout ? (
              <SignOut staff={staff || logout === "staff"} />
            ) : (
              <Link className="back-link" href="/" prefetch={false}>
                <ArrowLeft size={13} />
                <span>Trang chủ</span>
              </Link>
            )}

            <Brand compact />

            {back && logout ? (
              <SignOut staff={staff || logout === "staff"} />
            ) : (
              <Link href="/quan-tri" className="header-pill" prefetch={false} title="VN24">
                <Zap size={11} fill="currentColor" />
                <span>VN24</span>
              </Link>
            )}
          </div>

          <div className="header-info">
            <div>
              {eyebrow && <p className="header-eyebrow">{eyebrow}</p>}
              <h1>{title}</h1>
              {subtitle && <p className="header-sub">{subtitle}</p>}
            </div>
            {badge && <span className="status-badge">{badge}</span>}
          </div>
        </div>
      </header>
      <main className="content stack roomy">{children}</main>
    </div>
  );
}

export function Panel({
  title,
  subtitle,
  icon,
  iconTone = "blue",
  badge,
  badgeTone,
  home,
  children,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  iconTone?: "blue" | "amber" | "emerald";
  badge?: string;
  badgeTone?: "default" | "emerald";
  home?: boolean;
  children: ReactNode;
}) {
  const iconClass = iconTone === "blue" ? "section-icon" : `section-icon ${iconTone}`;
  const badgeClass = badgeTone === "emerald" ? "panel-badge emerald" : "panel-badge";

  return (
    <section className={home ? "panel home-panel stack" : "panel stack"}>
      <div className={home ? "panel-header plain" : "panel-header"}>
        <h2 className="section-title">
          {icon && <span className={iconClass}>{icon}</span>}
          <span>{title}</span>
        </h2>
        {subtitle && <p className="section-subtitle">{subtitle}</p>}
        {badge && <span className={badgeClass}>{badge}</span>}
      </div>
      {children}
    </section>
  );
}

export function Pagination({ href, page, hasNext }: {
  href: string;
  page: number;
  hasNext: boolean;
}) {
  function link(target: number) {
    return `${href}?trang=${target}`;
  }
  if (page <= 1 && !hasNext) return null;
  return (
    <nav className="pagination" aria-label="Phân trang hồ sơ">
      {page > 1 && <Link className="button secondary small" href={link(page - 1)} prefetch={false}>Trang trước</Link>}
      <span>Trang {page}</span>
      {hasNext && <Link className="button secondary small" href={link(page + 1)} prefetch={false}>Trang sau</Link>}
    </nav>
  );
}
