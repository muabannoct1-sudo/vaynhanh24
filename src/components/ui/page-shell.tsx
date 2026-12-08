import Link from "next/link";
import { ArrowLeft, Zap } from "lucide-react";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { getLoanStatusTone } from "@/lib/loans";
import { ROUTES } from "@/lib/routes";
import { Brand } from "./brand";
import { SignOutButton } from "./sign-out-button";

function badgeClassName(status: string) {
  const tone = getLoanStatusTone(status);
  return tone === "active" ? "status-badge" : `status-badge ${tone}`;
}

export function PageShell({
  children,
  title,
  eyebrow,
  subtitle,
  badge,
  back,
  staff,
  narrow,
  logout,
}: {
  children: ReactNode;
  title: string;
  eyebrow?: string;
  subtitle?: string;
  badge?: string;
  back?: string;
  staff?: boolean;
  narrow?: boolean;
  logout?: boolean | "staff";
}) {
  const isStaffLogout = Boolean(staff || logout === "staff");
  const contentClass = narrow ? "content narrow stack roomy" : "content stack roomy";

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
              <SignOutButton staff={isStaffLogout} />
            ) : (
              <Link className="back-link" href={ROUTES.home} prefetch={false}>
                <ArrowLeft size={13} />
                <span>Trang chủ</span>
              </Link>
            )}

            <Brand compact />

            {back && logout ? (
              <SignOutButton staff={isStaffLogout} />
            ) : (
              <Link href={ROUTES.admin} className="header-pill" prefetch={false} title="VN24">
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
            {badge && <span className={badgeClassName(badge)}>{badge}</span>}
          </div>

          {staff && <AdminNav />}
        </div>
      </header>
      <main className={contentClass}>{children}</main>
    </div>
  );
}
