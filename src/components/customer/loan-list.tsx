import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { LoanSummary } from "@/lib/database";
import { formatVnd, payableAmount } from "@/lib/loans";
import { ROUTES } from "@/lib/routes";

export function CustomerLoanList({ loans }: { loans: LoanSummary[] }) {
  if (loans.length === 0) {
    return <p className="empty">Chưa tìm thấy hồ sơ cho số điện thoại này.</p>;
  }

  return (
    <ul className="loan-list">
      {loans.map((loan, index) => (
        <li key={loan.id}>
          <Link className="loan-item" href={ROUTES.customerLoan(loan.id)} prefetch={false}>
            <div className="loan-description">
              <div className="loan-description-top">
                <span className="loan-index">#{index + 1}</span>
                <strong>{loan.contract_code}</strong>
              </div>
              <p className="loan-meta">{loan.status}</p>
            </div>
            <strong className="loan-amount">{formatVnd(payableAmount(loan))}</strong>
            <ChevronRight size={15} className="loan-arrow" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
