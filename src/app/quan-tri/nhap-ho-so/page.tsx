import { ImportLoansForm } from "@/components/admin/import-loans-form";
import { PageShell } from "@/components/ui/page-shell";
import { Panel } from "@/components/ui/panel";
import { requireStaff } from "@/lib/access";
import { ROUTES } from "@/lib/routes";

export const metadata = { title: "Nhập hồ sơ cũ" };

export default async function ImportLoansPage() {
  await requireStaff();

  return (
    <PageShell eyebrow="Hệ thống quản trị VN24," title="Nhập hồ sơ cũ" back={ROUTES.admin} staff logout>
      <Panel title="Tải tệp dữ liệu">
        <ImportLoansForm />
      </Panel>
    </PageShell>
  );
}
