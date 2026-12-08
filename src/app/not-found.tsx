import Link from "next/link";
import { PageShell, Panel } from "@/components/layout";

export default function NotFound() {
  return (
    <PageShell title="Trang không khả dụng">
      <Panel title="Kiểm tra lại đường dẫn">
        <p>Hồ sơ có thể đã được xóa hoặc tài khoản hiện tại chưa có quyền xem.</p>
        <Link href="/" className="button primary" prefetch={false}>Về trang chủ</Link>
      </Panel>
    </PageShell>
  );
}
