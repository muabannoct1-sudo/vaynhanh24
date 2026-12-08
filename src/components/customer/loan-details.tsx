import { Banknote, Download, QrCode, UserRound } from "lucide-react";
import { CopyButton } from "@/components/ui/copy-button";
import { Panel } from "@/components/ui/panel";
import type { Loan } from "@/lib/database";
import { displayPhone, formatVnd, getLoanStatusTone, payableAmount, paymentDue } from "@/lib/loans";
import { ROUTES } from "@/lib/routes";

export function LoanDetails({
  loan,
  showAccountName = false,
}: {
  loan: Loan;
  showAccountName?: boolean;
}) {
  const qrImageUrl = ROUTES.loanQr(loan.id, loan.version);
  const qrDownloadUrl = ROUTES.loanQrDownload(loan.id, loan.version);
  const statusClass = `status-${getLoanStatusTone(loan.status)}`;

  const showQr = paymentDue(loan);

  return (
    <div className={showQr ? "loan-details-grid" : "loan-details-grid single"}>
      <div className="stack roomy">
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
              <dd className={statusClass}>{loan.status || "—"}</dd>
            </div>
          </dl>
        </Panel>

        <Panel title="Thông tin khoản vay" icon={<Banknote size={15} />} iconTone="amber">
          <div className="balance-banner">
            <div>
              <p className="balance-label">Số tiền cần thanh toán</p>
              <p className="balance-amount">{formatVnd(payableAmount(loan))}</p>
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
      </div>

      {showQr && (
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
              <img className="qr-image" src={qrImageUrl} alt="Mã QR chuyển khoản" width={192} height={192} loading="lazy" />
            </div>
            <p className="qr-caption">Quét mã bằng ứng dụng Ngân hàng hoặc Ví điện tử</p>
            <a className="qr-download" href={qrDownloadUrl} download>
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

            {showAccountName && (
              <div className="bank-row">
                <div>
                  <p className="bank-row-label">Chủ tài khoản</p>
                  <p className="bank-row-value uppercase">{loan.account_name || "—"}</p>
                </div>
              </div>
            )}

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
    </div>
  );
}
