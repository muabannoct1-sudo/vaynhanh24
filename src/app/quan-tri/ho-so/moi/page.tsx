import { LoanEditorForm } from "@/components/admin/loan-editor-form";
import { PageShell } from "@/components/ui/page-shell";
import { readBankAccounts, requireStaff } from "@/lib/access";
import { ROUTES } from "@/lib/routes";

export const metadata = { title: "Tạo hồ sơ" };

export default async function CreateLoanPage() {
  const supabase = await requireStaff();
  const { accounts } = await readBankAccounts(supabase);

  return (
    <PageShell eyebrow="Hệ thống quản trị VN24," title="Tạo hồ sơ" back={ROUTES.admin} staff logout>
      <LoanEditorForm savedBanks={accounts} />
    </PageShell>
  );
}
