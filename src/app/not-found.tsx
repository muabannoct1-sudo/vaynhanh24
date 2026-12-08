import Link from "next/link";
import { PageShell } from "@/components/ui/page-shell";
import { Panel } from "@/components/ui/panel";
import { ROUTES } from "@/lib/routes";

export default function NotFound() {
  return (
    <PageShell title="Trang không khả dụng">
      <Panel title="Kiểm tra lại đường dẫn">
        <p className="section-subtitle">
          Hồ sơ có thể đã được xóa hoặc tài khoản hiện tại chưa có quyền xem.
        </p>
        <Link href={ROUTES.home} className="button primary full" prefetch={false}>
          Về trang chủ
        </Link>
      </Panel>
    </PageShell>
  );
}
