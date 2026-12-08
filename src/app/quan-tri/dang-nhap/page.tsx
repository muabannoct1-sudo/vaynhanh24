import { redirect } from "next/navigation";
import { StaffLoginForm } from "@/components/auth-forms";
import { PageShell, Panel } from "@/components/layout";
import { authFormProps } from "@/lib/access";
import { getStaff } from "@/lib/supabase/server";

export const metadata = { title: "Đăng nhập quản trị" };

export default async function StaffLogin() {
  const [staff, props] = await Promise.all([getStaff(), authFormProps()]);
  if (staff) redirect(staff.hasMfa ? "/quan-tri" : "/quan-tri/xac-thuc");

  return (
    <PageShell title="Đăng nhập quản trị" back="/">
      <Panel title="Tài khoản quản trị VN24"><StaffLoginForm {...props} /></Panel>
    </PageShell>
  );
}
