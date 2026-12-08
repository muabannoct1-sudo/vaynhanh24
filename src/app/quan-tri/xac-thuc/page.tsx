import { redirect } from "next/navigation";
import { MfaForm } from "@/components/auth/mfa-form";
import { PageShell } from "@/components/ui/page-shell";
import { Panel } from "@/components/ui/panel";
import { ROUTES } from "@/lib/routes";
import { getStaff } from "@/lib/supabase/server";

export const metadata = { title: "Xác thực quản trị" };

export default async function StaffMfaPage() {
  const staff = await getStaff();
  if (!staff) redirect(ROUTES.adminLogin);
  if (staff.hasMfa) redirect(ROUTES.admin);
  const { data, error } = await staff.supabase.auth.mfa.listFactors();
  if (error) throw new Error("Không thể tải phương thức xác thực.");

  return (
    <PageShell eyebrow="Bảo mật tài khoản," title="Xác thực quản trị" logout="staff">
      <Panel title="Xác thực hai lớp">
        {data.totp.length > 0 && (
          <p className="section-subtitle">Nhập mã hiện tại trong ứng dụng xác thực của bạn.</p>
        )}
        <MfaForm factorId={data.totp[0]?.id} />
      </Panel>
    </PageShell>
  );
}
