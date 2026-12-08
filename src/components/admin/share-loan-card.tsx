import { Send } from "lucide-react";
import { CopyButton } from "@/components/ui/copy-button";
import { ROUTES } from "@/lib/routes";

export function ShareLoanCard({ id }: { id: string }) {
  const path = ROUTES.customerLoan(id);

  return (
    <section className="share-card">
      <div className="share-card-header">
        <div className="share-card-title">
          <Send size={14} />
          <h4>Link hồ sơ gửi khách hàng</h4>
        </div>
        <span className="share-card-pill">Sẵn sàng gửi Zalo</span>
      </div>
      <p className="share-card-desc">
        Khách hàng mở link và nhập đúng số điện thoại đã đăng ký để xem thông tin thanh toán.
      </p>
      <div className="share-card-actions">
        <CopyButton value={path} label="Copy Link" mode="link" variant="share-white" />
        <CopyButton value={path} label="Copy Tin nhắn Zalo" mode="zalo" variant="share-amber" />
      </div>
    </section>
  );
}
