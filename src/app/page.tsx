import Link from "next/link";
import { FileText, QrCode, ShieldCheck } from "lucide-react";
import { redirect } from "next/navigation";
import { PhoneForm } from "@/components/auth-forms";
import { Brand, Panel, SignOut } from "@/components/layout";
import { authFormProps } from "@/lib/access";
import { isLoanId, normalizePhone } from "@/lib/loans";
import { getSession } from "@/lib/supabase/server";

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ claims }, params, authProps] = await Promise.all([getSession(), searchParams, authFormProps()]);
  const loanId = isLoanId(params["ho-so"]) ? params["ho-so"] : undefined;
  const loggedIn = Boolean(normalizePhone(claims?.phone));
  if (loanId && loggedIn) redirect(`/ho-so/${loanId}`);

  return (
    <div className="page">
      <header className="hero">
        <div className="hero-inner">
          <div className="topbar">
            <Brand />
            <Link href="/quan-tri" className="header-button" prefetch={false}>Quản trị</Link>
          </div>
          <h1>Tra cứu khoản vay<br />VayNhanh24</h1>
          <p>Xem hồ sơ, theo dõi kỳ hạn và tra cứu thông tin chuyển khoản trên điện thoại.</p>
          <ul className="features">
            <li><FileText size={18} /> Hồ sơ khoản vay</li>
            <li><ShieldCheck size={18} /> Xác thực SMS</li>
            <li><QrCode size={18} /> Thanh toán QR</li>
          </ul>
        </div>
      </header>
      <main className="content">
        <Panel title="Tra cứu & thanh toán khoản vay">
          {params.loan != null && (
            <p className="message">Liên kết từ ứng dụng cũ đã hết hiệu lực. Đăng nhập để tra cứu hồ sơ đã chuyển sang hệ thống mới.</p>
          )}
          {loanId && <p className="message">Xác thực số điện thoại đã đăng ký để mở hồ sơ được chia sẻ.</p>}
          {loggedIn ? (
            <div className="actions">
              <Link href="/ho-so" className="button primary" prefetch={false}>Xem hồ sơ của tôi</Link>
              <SignOut />
            </div>
          ) : <PhoneForm {...authProps} loanId={loanId} />}
        </Panel>
      </main>
      <footer>© {new Date().getFullYear()} VayNhanh24</footer>
    </div>
  );
}
