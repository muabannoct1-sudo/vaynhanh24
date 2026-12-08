import { ImportForm } from "@/components/admin-list";
import { PageShell, Panel } from "@/components/layout";
import { requireStaff } from "@/lib/access";

export const metadata = { title: "Nhập hồ sơ cũ" };

export default async function ImportPage() {
  await requireStaff();
  return (
    <PageShell title="Nhập hồ sơ cũ" back="/quan-tri" staff logout>
      <Panel title="Tải tệp dữ liệu"><ImportForm /></Panel>
    </PageShell>
  );
}
