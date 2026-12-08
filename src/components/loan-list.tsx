import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { LoanSummary } from "@/lib/database";
import { displayPhone, formatVnd, settledStatus } from "@/lib/loans";

export function LoanList({ loans, staff }: { loans: LoanSummary[]; staff?: boolean }) {
  if (loans.length === 0) {
    return <p className="empty">{staff ? "Không có hồ sơ phù hợp." : "Chưa tìm thấy hồ sơ cho số điện thoại này."}</p>;
  }
  return (
    <ul className="loan-list">
      {loans.map((loan, index) => (
        <li key={loan.id}>
          <Link className="loan-item" href={`${staff ? "/quan-tri" : ""}/ho-so/${loan.id}`} prefetch={false}>
            <div className="loan-description">
              <div className="loan-description-top">
                <span className="loan-index">#{index + 1}</span>
                <strong>{staff ? loan.full_name : loan.contract_code}</strong>
              </div>
              <p className="loan-meta">
                {staff ? (
                  <>
                    <span className="loan-meta-phone">{displayPhone(loan.phone)}</span>
                    {" • "}
                    <span>{loan.contract_code}</span>
                  </>
                ) : (
                  <span>{loan.status}</span>
                )}
              </p>
            </div>
            <strong className="loan-amount">{formatVnd(loan.status === settledStatus ? 0 : loan.pay_amount)}</strong>
            <ChevronRight size={15} className="loan-arrow" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
