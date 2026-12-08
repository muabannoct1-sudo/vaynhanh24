import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { ChangeEmailForm, ChangePasswordForm } from "@/components/admin/account-settings-forms";
import { MfaForm } from "@/components/auth/mfa-form";
import { PageShell } from "@/components/ui/page-shell";
import { Panel } from "@/components/ui/panel";
import { ROUTES } from "@/lib/routes";
import { getStaff } from "@/lib/supabase/server";

export const metadata = { title: "Tài khoản & Bảo mật" };

export default async function AdminAccountPage() {
  const staff = await getStaff();
  if (!staff) redirect(ROUTES.adminLogin);
  if (staff.needsMfa) redirect(ROUTES.adminMfa);

  const { data } = await staff.supabase.auth.getUser();
  const currentEmail = data.user?.email ?? "";

  return (
    <PageShell
      eyebrow="Cài đặt quản trị,"
      title="Tài khoản & Bảo mật"
      subtitle={currentEmail || undefined}
      badge={staff.mfaEnabled ? "Đang bật 2FA" : "Đang tắt 2FA"}
      back={ROUTES.admin}
      staff
      logout
    >
      <div className="loan-details-grid">
        <div className="stack roomy">
          <ChangeEmailForm currentEmail={currentEmail} />
          <ChangePasswordForm />
        </div>

        <Panel
          title="Xác thực hai lớp (2FA)"
          icon={<ShieldCheck size={15} />}
          iconTone="emerald"
          badge={staff.mfaEnabled ? "Đang bật" : "Đang tắt"}
          badgeTone={staff.mfaEnabled ? "emerald" : "default"}
        >
          <MfaForm
            factorId={staff.factorId}
            mfaEnabled={staff.mfaEnabled}
            needsMfa={staff.needsMfa}
          />
        </Panel>
      </div>
    </PageShell>
  );
}
