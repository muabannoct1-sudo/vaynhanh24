import Link from "next/link";
import { Plus, Upload } from "lucide-react";
import { AdminList } from "@/components/admin-list";
import { PageShell, Panel } from "@/components/layout";
import { requireStaff } from "@/lib/access";

export const metadata = { title: "Quản lý hồ sơ" };

export default async function Admin() {
  const supabase = await requireStaff();
  const { data, error } = await supabase.rpc("search_loans", { search_text: "", start_at: 0 });
  if (error) throw new Error("Không thể tải danh sách hồ sơ.");
  return (
    <PageShell title="Quản lý hồ sơ" staff logout>
      <Panel title="Hồ sơ khách hàng">
        <div className="actions">
          <Link className="button primary" href="/quan-tri/ho-so/moi" prefetch={false}><Plus size={18} /> Tạo hồ sơ</Link>
          <Link className="button secondary" href="/quan-tri/nhap-ho-so" prefetch={false}><Upload size={17} /> Nhập hồ sơ cũ</Link>
        </div>
        <AdminList loans={data} />
      </Panel>
    </PageShell>
  );
}
