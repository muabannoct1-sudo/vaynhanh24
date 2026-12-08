import { redirect } from "next/navigation";
import { MfaForm } from "@/components/auth/mfa-form";
import { PageShell } from "@/components/ui/page-shell";
import { Panel } from "@/components/ui/panel";
import { ROUTES } from "@/lib/routes";
import { getStaff } from "@/lib/supabase/server";

export const metadata = { title: "Bảo mật & Xác thực 2 lớp" };

export default async function StaffMfaPage() {
  const staff = await getStaff();
  if (!staff) redirect(ROUTES.adminLogin);

  const badge = staff.needsMfa ? "Cần xác minh" : staff.mfaEnabled ? "Đang bật 2FA" : "Đang tắt 2FA";

  return (
    <PageShell
      eyebrow="Bảo mật tài khoản,"
      title={staff.needsMfa ? "Xác thực quản trị" : "Bảo mật 2 lớp (2FA)"}
      badge={badge}
      back={staff.needsMfa ? undefined : ROUTES.admin}
      narrow
      logout="staff"
    >
      <Panel title="Xác thực hai lớp (TOTP)">
        {staff.needsMfa && (
          <p className="section-subtitle">
            Tài khoản của bạn đang bật 2FA. Nhập mã hiện tại trong ứng dụng xác thực để tiếp tục.
          </p>
        )}
        <MfaForm
          factorId={staff.factorId}
          mfaEnabled={staff.mfaEnabled}
          needsMfa={staff.needsMfa}
        />
      </Panel>
    </PageShell>
  );
}
