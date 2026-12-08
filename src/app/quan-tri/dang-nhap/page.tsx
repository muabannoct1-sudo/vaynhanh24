import { redirect } from "next/navigation";
import { StaffLoginForm } from "@/components/auth/staff-login-form";
import { PageShell } from "@/components/ui/page-shell";
import { Panel } from "@/components/ui/panel";
import { authFormProps } from "@/lib/access";
import { ROUTES } from "@/lib/routes";
import { getStaff } from "@/lib/supabase/server";

export const metadata = { title: "Đăng nhập quản trị" };

export default async function StaffLoginPage() {
  const [staff, props] = await Promise.all([getStaff(), authFormProps()]);
  if (staff) redirect(staff.needsMfa ? ROUTES.adminMfa : ROUTES.admin);

  return (
    <PageShell eyebrow="Hệ thống quản trị VN24," title="Đăng nhập quản trị" back={ROUTES.home} narrow>
      <Panel title="Tài khoản quản trị VN24">
        <StaffLoginForm {...props} />
      </Panel>
    </PageShell>
  );
}
