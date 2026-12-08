import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import type { ReactNode } from "react";
import "@fontsource-variable/inter";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "VayNhanh24", template: "%s | VayNhanh24" },
  description: "Tra cứu hồ sơ và xem thông tin thanh toán khoản vay VayNhanh24.",
  appleWebApp: { capable: true, title: "VayNhanh24", statusBarStyle: "black-translucent" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#1e40af" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  await connection();
  return <html lang="vi"><body>{children}</body></html>;
}
