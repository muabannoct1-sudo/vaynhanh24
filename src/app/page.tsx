import Link from "next/link";
import { CheckCircle2, Clock, Info, QrCode, ShieldCheck, Zap } from "lucide-react";
import { PhoneLookupForm } from "@/components/customer/phone-lookup-form";
import { Brand } from "@/components/ui/brand";
import { Panel } from "@/components/ui/panel";
import { SignOutButton } from "@/components/ui/sign-out-button";
import { getCustomerLookup, lookupConfig } from "@/lib/customer-lookup";
import { isLoanId } from "@/lib/loans";
import { ROUTES } from "@/lib/routes";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [session, params] = await Promise.all([getCustomerLookup(), searchParams]);
  const loanId = isLoanId(params["ho-so"]) ? params["ho-so"] : undefined;

  return (
    <div className="page home-page">
      <div className="hero home-stage">
        <div className="hero-inner home-stage-inner">
          <header className="topbar">
            <Brand />
            <Link href={ROUTES.admin} className="header-pill" prefetch={false} title="VN24">
              <Zap size={11} fill="currentColor" />
              <span>VN24</span>
            </Link>
          </header>

          <main className="home-grid">
            <section className="home-intro">
              <span className="hero-badge">Giải ngân siêu tốc • Minh bạch 100%</span>
              <h1>Hỗ trợ tài chính nhanh chóng ngay trên điện thoại</h1>
              <p className="hero-lead">
                Tra cứu hợp đồng, theo dõi lịch thanh toán và quét mã QR thanh toán khoản vay mọi lúc mọi nơi chỉ với số điện thoại đăng ký.
              </p>

              <ul className="features">
                <li>
                  <span className="feature-icon amber"><Clock size={16} /></span>
                  <span className="feature-title">Duyệt 5 phút</span>
                  <span className="feature-sub">Tự động 24/7</span>
                </li>
                <li>
                  <span className="feature-icon emerald"><ShieldCheck size={16} /></span>
                  <span className="feature-title">Bảo mật cao</span>
                  <span className="feature-sub">An toàn tuyệt đối</span>
                </li>
                <li>
                  <span className="feature-icon sky"><QrCode size={16} /></span>
                  <span className="feature-title">QR Tiện lợi</span>
                  <span className="feature-sub">Xác nhận tức thì</span>
                </li>
              </ul>
            </section>

            <section className="home-form-col">
              <Panel
                home
                title="Tra cứu & Thanh toán khoản vay"
                subtitle="Nhập số điện thoại đã đăng ký hồ sơ để xem chi tiết"
              >
                {params.loan != null && (
                  <p className="message">
                    <Info size={15} />
                    <span>Liên kết từ ứng dụng cũ đã hết hiệu lực. Nhập số điện thoại để tra cứu hồ sơ đã chuyển sang hệ thống mới.</span>
                  </p>
                )}
                {loanId && (
                  <p className="message">
                    <Info size={15} />
                    <span>Hệ thống đã tìm thấy hồ sơ hợp đồng của bạn. Vui lòng nhập đúng <strong>Số điện thoại</strong> đã đăng ký để mở thông tin thanh toán.</span>
                  </p>
                )}
                <PhoneLookupForm enabled={Boolean(lookupConfig())} loanId={loanId} />
                {session && !loanId && (
                  <div className="actions">
                    <Link href={ROUTES.customerLoans} className="button secondary small" prefetch={false}>
                      Xem hồ sơ của tôi
                    </Link>
                    <SignOutButton />
                  </div>
                )}
              </Panel>
            </section>
          </main>
        </div>
      </div>

      <footer className="home-footer">
        <div className="trust-badges">
          <span><CheckCircle2 size={14} /> Không phí ẩn</span>
          <span><CheckCircle2 size={14} /> Hỗ trợ 24/7</span>
          <span><CheckCircle2 size={14} /> Bảo mật SSL</span>
        </div>
        <p className="copyright">© {new Date().getFullYear()} VayNhanh24 Financial Services. Mọi quyền được bảo lưu.</p>
      </footer>
    </div>
  );
}
