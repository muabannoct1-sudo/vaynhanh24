import { notFound } from "next/navigation";
import { LoanEditorForm } from "@/components/admin/loan-editor-form";
import { PageShell } from "@/components/ui/page-shell";
import { readBankAccounts, readLoan, requireStaff } from "@/lib/access";
import { ROUTES } from "@/lib/routes";

export const metadata = { title: "Chỉnh sửa hồ sơ" };

export default async function EditLoanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [supabase, { id }] = await Promise.all([requireStaff(), params]);
  const [loan, { accounts }] = await Promise.all([
    readLoan(supabase, id),
    readBankAccounts(supabase),
  ]);
  if (!loan) notFound();

  return (
    <PageShell
      eyebrow="Chỉnh sửa thông tin,"
      title="Chỉnh sửa hồ sơ"
      subtitle={loan.contract_code}
      back={ROUTES.adminLoan(id)}
      staff
      logout
    >
      <LoanEditorForm loan={loan} savedBanks={accounts} />
    </PageShell>
  );
}
