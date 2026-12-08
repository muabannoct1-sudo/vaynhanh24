import { AdminLoanList } from "@/components/admin/admin-loan-list";
import { PageShell } from "@/components/ui/page-shell";
import { requireStaff } from "@/lib/access";

export const metadata = { title: "Quản lý hồ sơ" };

export default async function AdminPage() {
  const supabase = await requireStaff();
  const { data, error } = await supabase.rpc("search_loans", { search_text: "", start_at: 0 });
  if (error) throw new Error("Không thể tải danh sách hồ sơ.");

  return (
    <PageShell eyebrow="Hệ thống quản trị VN24," title="Quản lý hồ sơ" staff logout>
      <AdminLoanList initialLoans={data} />
    </PageShell>
  );
}
