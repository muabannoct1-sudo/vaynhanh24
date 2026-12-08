import { notFound } from "next/navigation";
import { PageShell } from "@/components/layout";
import { LoanDetails } from "@/components/loan-details";
import { readLoan, requireCustomer } from "@/lib/access";
import { isLoanId } from "@/lib/loans";

export const metadata = { title: "Chi tiết khoản vay" };

export default async function CustomerLoan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isLoanId(id)) notFound();
  const { supabase, phone } = await requireCustomer(id);
  const loan = await readLoan(supabase, id, phone);
  if (!loan) notFound();

  return (
    <PageShell title={loan.full_name} subtitle={loan.contract_code} back="/ho-so" logout>
      <LoanDetails loan={loan} />
    </PageShell>
  );
}
