import Link from "next/link";
import { Upload, UserPlus, Zap } from "lucide-react";
import { AdminList } from "@/components/admin-list";
import { PageShell } from "@/components/layout";
import { requireStaff } from "@/lib/access";

export const metadata = { title: "Quản lý hồ sơ" };

export default async function Admin() {
  const supabase = await requireStaff();
  const { data, error } = await supabase.rpc("search_loans", { search_text: "", start_at: 0 });
  if (error) throw new Error("Không thể tải danh sách hồ sơ.");
  return (
    <PageShell eyebrow="Hệ thống quản trị VN24," title="Quản lý hồ sơ" staff logout>
      <section className="admin-panel">
        <div className="admin-panel-header">
          <div className="admin-panel-title">
            <Zap size={14} fill="currentColor" />
            <span>QUẢN LÝ HỒ SƠ VN24</span>
            <span className="admin-count-badge">{data.length} hồ sơ</span>
          </div>
          <div className="actions">
            <Link className="button primary small" href="/quan-tri/ho-so/moi" prefetch={false}>
              <UserPlus size={13} />
              <span>Thêm khách mới</span>
            </Link>
            <Link className="button secondary small" href="/quan-tri/nhap-ho-so" prefetch={false}>
              <Upload size={13} />
              <span>Nhập cũ</span>
            </Link>
          </div>
        </div>
        <AdminList loans={data} />
      </section>
    </PageShell>
  );
}
