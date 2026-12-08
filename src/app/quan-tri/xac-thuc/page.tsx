import { redirect } from "next/navigation";
import { MfaForm } from "@/components/auth-forms";
import { PageShell, Panel } from "@/components/layout";
import { getStaff } from "@/lib/supabase/server";

export const metadata = { title: "Xác thực quản trị" };

export default async function StaffMfa() {
  const staff = await getStaff();
  if (!staff) redirect("/quan-tri/dang-nhap");
  if (staff.hasMfa) redirect("/quan-tri");
  const { data, error } = await staff.supabase.auth.mfa.listFactors();
  if (error) throw new Error("Không thể tải phương thức xác thực.");

  return (
    <PageShell title="Xác thực quản trị" logout="staff">
      <Panel title="Xác thực hai lớp">
        {data.totp.length > 0 && <p>Nhập mã hiện tại trong ứng dụng xác thực của bạn.</p>}
        <MfaForm factorId={data.totp[0]?.id} />
      </Panel>
    </PageShell>
  );
}
