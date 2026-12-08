import Link from "next/link";
import { ChevronRight, FileText } from "lucide-react";
import type { LoanSummary } from "@/lib/database";
import { displayPhone, formatVnd, settledStatus } from "@/lib/loans";

export function LoanList({ loans, staff }: { loans: LoanSummary[]; staff?: boolean }) {
  if (loans.length === 0) {
    return <p className="empty">{staff ? "Không có hồ sơ phù hợp." : "Chưa tìm thấy hồ sơ cho số điện thoại này."}</p>;
  }
  return (
    <ul className="loan-list">
      {loans.map((loan) => (
        <li key={loan.id}>
          <Link className="loan-item" href={`${staff ? "/quan-tri" : ""}/ho-so/${loan.id}`} prefetch={false}>
            <span className="section-icon"><FileText size={18} /></span>
            <div className="loan-description">
              <strong>{staff ? loan.full_name : loan.contract_code}</strong>
              <span>{staff ? `${loan.contract_code} · ${displayPhone(loan.phone)}` : loan.status}</span>
            </div>
            <strong className="loan-amount">{formatVnd(loan.status === settledStatus ? 0 : loan.pay_amount)}</strong>
            <ChevronRight size={17} className="loan-arrow" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
