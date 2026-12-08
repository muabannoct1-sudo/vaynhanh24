import { Banknote, Download, QrCode, Send, UserRound } from "lucide-react";
import type { Loan } from "@/lib/database";
import { displayPhone, formatVnd, paymentDue, settledStatus } from "@/lib/loans";
import { CopyButton } from "./clipboard";
import { Panel } from "./layout";

export function LoanDetails({ loan }: { loan: Loan }) {
  const image = `/api/ho-so/${loan.id}/qr?v=${loan.version}`;
  const dueAmount = loan.status === settledStatus ? 0 : loan.pay_amount;

  return (
    <>
      <Panel
        title="Thông tin khách hàng"
        icon={<UserRound size={15} />}
        iconTone="blue"
        badge={`HĐ: ${loan.contract_code}`}
      >
        <dl className="info-rows">
          <div className="info-row">
            <dt>Họ và tên:</dt>
            <dd className="strong-name">{loan.full_name || "—"}</dd>
          </div>
          <div className="info-row">
            <dt>Số điện thoại:</dt>
            <dd>{displayPhone(loan.phone) || "—"}</dd>
          </div>
          <div className="info-row">
            <dt>Trạng thái hồ sơ:</dt>
            <dd className="status-active">{loan.status || "—"}</dd>
          </div>
        </dl>
      </Panel>

      <Panel title="Thông tin khoản vay" icon={<Banknote size={15} />} iconTone="amber">
        <div className="balance-banner">
          <div>
            <p className="balance-label">Số tiền cần thanh toán</p>
            <p className="balance-amount">{formatVnd(dueAmount)}</p>
          </div>
          <div className="balance-due">
            <p className="balance-label">Hạn thanh toán</p>
            <p className="balance-date">{loan.due_date || "—"}</p>
          </div>
        </div>

        <div className="stat-grid">
          <div className="stat-box">
            <p className="stat-box-label">Tổng khoản vay</p>
            <p className="stat-box-value">{formatVnd(loan.total_loan)}</p>
          </div>
          <div className="stat-box">
            <p className="stat-box-label">Kỳ hạn / Ghi chú</p>
            <p className="stat-box-value">{loan.loan_term || "—"}</p>
          </div>
        </div>
      </Panel>

      {paymentDue(loan) && (
        <Panel
          title="Thanh toán & Mã QR"
          icon={<QrCode size={15} />}
          iconTone="emerald"
          badge="Chuyển khoản 24/7"
          badgeTone="emerald"
        >
          <div className="qr-card">
            <div className="qr-frame">
              {/* eslint-disable-next-line @next/next/no-img-element -- Ảnh riêng tư cần gửi cookie xác thực trực tiếp. */}
              <img className="qr-image" src={image} alt="Mã QR chuyển khoản" width={192} height={192} loading="lazy" />
            </div>
            <p className="qr-caption">Quét mã bằng ứng dụng Ngân hàng hoặc Ví điện tử</p>
            <a className="qr-download" href={`${image}&tai=1`} download>
              <Download size={14} />
              <span>Tải ảnh mã QR về máy</span>
            </a>
          </div>

          <div className="bank-rows">
            <div className="bank-row">
              <div>
                <p className="bank-row-label">Ngân hàng thụ hưởng</p>
                <p className="bank-row-value">{loan.bank_name || "—"}</p>
              </div>
            </div>

            <div className="bank-row">
              <div>
                <p className="bank-row-label">Số tài khoản</p>
                <p className="bank-row-value account-no">{loan.account_no || "—"}</p>
              </div>
              {loan.account_no && <CopyButton value={loan.account_no} label="Sao chép" variant="outline" />}
            </div>

            <div className="bank-row">
              <div>
                <p className="bank-row-label">Chủ tài khoản</p>
                <p className="bank-row-value uppercase">{loan.account_name || "—"}</p>
              </div>
            </div>

            <div className="bank-row highlight">
              <div>
                <p className="bank-row-label">Nội dung chuyển khoản (Bắt buộc)</p>
                <p className="bank-row-value">{loan.transfer_note || "—"}</p>
              </div>
              {loan.transfer_note && <CopyButton value={loan.transfer_note} label="Sao chép" variant="solid" />}
            </div>
          </div>
        </Panel>
      )}
    </>
  );
}

export function ShareLoan({ id }: { id: string }) {
  const path = `/ho-so/${id}`;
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
