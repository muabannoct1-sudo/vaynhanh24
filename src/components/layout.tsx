import Link from "next/link";
import { ArrowLeft, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { signOut } from "@/app/auth-actions";

export function Brand() {
  return (
    <Link href="/" className="brand" prefetch={false} aria-label="VayNhanh24, trang chủ">
      {/* eslint-disable-next-line @next/next/no-img-element -- This local logo is already cropped and optimized. */}
      <img src="/brand/vaynhanh24-logo.webp" alt="" width={540} height={98} />
    </Link>
  );
}

export function SignOut({ staff }: { staff?: boolean }) {
  return (
    <form action={signOut}>
      {staff && <input type="hidden" name="staff" value="1" />}
      <button className="header-button"><LogOut size={15} /> Đăng xuất</button>
    </form>
  );
}

export function PageShell({ children, title, subtitle, back, staff, logout }: {
  children: ReactNode;
  title: string;
  subtitle?: string;
  back?: string;
  staff?: boolean;
  logout?: boolean | "staff";
}) {
  return (
    <div className={staff ? "page wide" : "page"}>
      <header className="hero compact">
        <div className="hero-inner">
          <div className="topbar">
            <Brand />
            {logout && <SignOut staff={staff || logout === "staff"} />}
          </div>
          {back && <Link className="back-link" href={back} prefetch={false}><ArrowLeft size={15} /> Quay lại</Link>}
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </header>
      <main className="content stack roomy">{children}</main>
    </div>
  );
}

export function Panel({ title, icon, children }: { title: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <section className="panel stack">
      <h2 className="section-title">{icon && <span className="section-icon">{icon}</span>}{title}</h2>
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
      {page > 1 && <Link className="button secondary" href={link(page - 1)} prefetch={false}>Trang trước</Link>}
      <span>Trang {page}</span>
      {hasNext && <Link className="button secondary" href={link(page + 1)} prefetch={false}>Trang sau</Link>}
    </nav>
  );
}
