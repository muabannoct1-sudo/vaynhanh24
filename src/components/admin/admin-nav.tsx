"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Landmark, LayoutDashboard, Settings, UserPlus } from "lucide-react";
import { ROUTES } from "@/lib/routes";

const NAV_ITEMS = [
  { href: ROUTES.admin, label: "Hồ sơ", icon: LayoutDashboard, exact: true },
  { href: ROUTES.adminNewLoan, label: "Thêm khách", icon: UserPlus, exact: false },
  { href: ROUTES.adminBanks, label: "Ngân hàng", icon: Landmark, exact: false },
  { href: ROUTES.adminAccount, label: "Tài khoản", icon: Settings, exact: false },
] as const;

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="admin-nav" aria-label="Điều hướng quản trị">
      {NAV_ITEMS.map(({ href, label, icon: Icon, exact }) => {
        const active = exact
          ? pathname === href || (pathname.startsWith("/quan-tri/ho-so/") && pathname !== ROUTES.adminNewLoan)
          : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            prefetch={false}
            className={active ? "admin-nav-link active" : "admin-nav-link"}
          >
            <Icon size={14} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
