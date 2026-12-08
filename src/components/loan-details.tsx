import { Banknote, Download, FileText, QrCode, UserRound } from "lucide-react";
import type { Loan } from "@/lib/database";
import { displayPhone, formatVnd, paymentDue, settledStatus } from "@/lib/loans";
import { CopyButton } from "./clipboard";
import { Panel } from "./layout";

function Detail({ name, value, copy }: { name: string; value: string; copy?: boolean }) {
  return (
    <div className="detail">
      <dt>{name}</dt>
      <dd>
        <span>{value || "—"}</span>
        {copy && value && <CopyButton value={value} label={`Sao chép ${name.toLowerCase()}`} />}
      </dd>
    </div>
  );
}

export function LoanDetails({ loan }: { loan: Loan }) {
  const image = `/api/ho-so/${loan.id}/qr?v=${loan.version}`;
  return (
    <>
      <Panel title="Thông tin khách hàng" icon={<UserRound size={18} />}>
        <dl className="details">
          <Detail name="Họ và tên" value={loan.full_name} />
          <Detail name="Số điện thoại" value={displayPhone(loan.phone)} />
          <Detail name="Mã hợp đồng" value={loan.contract_code} />
          <Detail name="Trạng thái" value={loan.status} />
        </dl>
      </Panel>
      <Panel title="Thông tin khoản vay" icon={<Banknote size={18} />}>
        <div className="balance">
          <span>Số tiền cần thanh toán</span>
          <strong>{formatVnd(loan.status === settledStatus ? 0 : loan.pay_amount)}</strong>
        </div>
        <dl className="details">
          <Detail name="Ngày đến hạn" value={loan.due_date} />
          <Detail name="Tổng khoản vay" value={formatVnd(loan.total_loan)} />
          <Detail name="Kỳ hạn" value={loan.loan_term} />
        </dl>
      </Panel>
      {paymentDue(loan) && (
        <Panel title="Thanh toán & mã QR" icon={<QrCode size={18} />}>
          <div className="qr-block">
            {/* eslint-disable-next-line @next/next/no-img-element -- Ảnh riêng tư cần gửi cookie xác thực trực tiếp. */}
            <img className="qr-image" src={image} alt="Mã QR chuyển khoản" width={224} height={224} loading="lazy" />
            <a className="button secondary small" href={`${image}&tai=1`} download><Download size={16} /> Tải mã QR</a>
          </div>
          <p className="message">Đối chiếu tên người nhận, số tài khoản và số tiền trong ứng dụng ngân hàng trước khi xác nhận.</p>
          <dl className="details">
            <Detail name="Ngân hàng" value={loan.bank_name} />
            <Detail name="Số tài khoản" value={loan.account_no} copy />
            <Detail name="Chủ tài khoản" value={loan.account_name} />
            <Detail name="Nội dung chuyển khoản" value={loan.transfer_note} copy />
          </dl>
        </Panel>
      )}
    </>
  );
}

export function ShareLoan({ id }: { id: string }) {
  const path = `/ho-so/${id}`;
  return (
    <Panel title="Chia sẻ với khách hàng" icon={<FileText size={18} />}>
      <p>Khách hàng xác thực số điện thoại đã đăng ký để xem hồ sơ.</p>
      <div className="actions">
        <CopyButton value={path} label="Sao chép liên kết" mode="link" />
        <CopyButton value={path} label="Sao chép tin nhắn Zalo" mode="zalo" />
      </div>
    </Panel>
  );
}
