import { AdminLoanList } from "@/components/admin/admin-loan-list";
import { PageShell } from "@/components/ui/page-shell";
import { readBankAccounts, requireStaff } from "@/lib/access";

export const metadata = { title: "Quản lý hồ sơ" };

export default async function AdminPage() {
  const supabase = await requireStaff();
  const [loansResult, banksResult] = await Promise.all([
    supabase.rpc("search_loans", { search_text: "", start_at: 0 }),
    readBankAccounts(supabase),
  ]);
  if (loansResult.error) throw new Error("Không thể tải danh sách hồ sơ.");

  return (
    <PageShell
      eyebrow="Trung tâm quản trị VN24,"
      title="Tổng quan & Hồ sơ"
      staff
      logout
    >
      <AdminLoanList
        initialLoans={loansResult.data}
        savedBankCount={banksResult.accounts.length}
      />
    </PageShell>
  );
}
