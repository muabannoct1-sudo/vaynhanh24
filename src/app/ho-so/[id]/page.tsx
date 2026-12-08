import { notFound } from "next/navigation";
import { PageShell } from "@/components/layout";
import { LoanDetails } from "@/components/loan-details";
import { requireCustomer } from "@/lib/access";
import { customerLoans } from "@/lib/customer-lookup";
import { isLoanId, loanColumns } from "@/lib/loans";

export const metadata = { title: "Chi tiết khoản vay" };

export default async function CustomerLoan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isLoanId(id)) notFound();
  const session = await requireCustomer(id);
  const { data: loan, error } = await customerLoans(session, id).select(loanColumns).maybeSingle();
  if (error) throw new Error("Không thể tải hồ sơ.");
  if (!loan) notFound();

  return (
    <PageShell
      eyebrow="Xin chào khách hàng,"
      title={loan.full_name}
      badge={loan.status}
      back="/ho-so"
      logout
    >
      <LoanDetails loan={loan} />
    </PageShell>
  );
}
