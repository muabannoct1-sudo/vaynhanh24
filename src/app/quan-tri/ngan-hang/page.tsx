import { BankAccountsManager } from "@/components/admin/bank-accounts-manager";
import { PageShell } from "@/components/ui/page-shell";
import { readBankAccounts, requireStaff } from "@/lib/access";
import { ROUTES } from "@/lib/routes";

export const metadata = { title: "Ngân hàng nhận tiền" };

export default async function AdminBanksPage() {
  const supabase = await requireStaff();
  const { accounts, unavailable } = await readBankAccounts(supabase);

  return (
    <PageShell
      eyebrow="Hệ thống quản trị VN24,"
      title="Ngân hàng nhận tiền"
      subtitle="Lưu sẵn tài khoản ngân hàng để chọn nhanh khi tạo hồ sơ gửi khách"
      back={ROUTES.admin}
      staff
      logout
    >
      <BankAccountsManager initialAccounts={accounts} unavailable={unavailable} />
    </PageShell>
  );
}
