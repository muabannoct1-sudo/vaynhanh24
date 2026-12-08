import { notFound, redirect } from "next/navigation";
import { LoanDetails } from "@/components/customer/loan-details";
import { PageShell } from "@/components/ui/page-shell";
import { requireCustomer } from "@/lib/access";
import { customerLoans } from "@/lib/customer-lookup";
import { customerLoanColumns, isLoanId } from "@/lib/loans";
import { ROUTES } from "@/lib/routes";

export const metadata = { title: "Chi tiết khoản vay" };

export default async function CustomerLoanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isLoanId(id)) notFound();
  const session = await requireCustomer(id);
  const { data: loan, error } = await customerLoans(session, id).select(customerLoanColumns).maybeSingle();
  if (error) throw new Error("Không thể tải hồ sơ.");

  if (!loan) {
    // If customer had a general phone session for a different phone and opened another loan link,
    // prompt them to verify the phone number for this specific shared link instead of a hard 404.
    if (!session.loanId) redirect(ROUTES.homeWithLoan(id));
    notFound();
  }

  return (
    <PageShell
      eyebrow="Xin chào khách hàng,"
      title={loan.full_name}
      badge={loan.status}
      back={session.loanId ? undefined : ROUTES.customerLoans}
      logout
    >
      <LoanDetails loan={loan} />
    </PageShell>
  );
}
