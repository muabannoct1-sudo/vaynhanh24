import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye, Pencil } from "lucide-react";
import { PageShell } from "@/components/layout";
import { LoanDetails, ShareLoan } from "@/components/loan-details";
import { DeleteLoan } from "@/components/loan-editor";
import { readLoan, requireStaff } from "@/lib/access";

export const metadata = { title: "Chi tiết hồ sơ quản trị" };

export default async function AdminLoan({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ "da-luu"?: string; "xem-truoc"?: string }>;
}) {
  const [supabase, { id }, query] = await Promise.all([requireStaff(), params, searchParams]);
  const loan = await readLoan(supabase, id);
  if (!loan) notFound();
  if (query["xem-truoc"] === "1") {
    return (
      <PageShell
        eyebrow="Xin chào khách hàng,"
        title={loan.full_name}
        badge={loan.status}
        back={`/quan-tri/ho-so/${id}`}
      >
        <LoanDetails loan={loan} />
      </PageShell>
    );
  }

  return (
    <PageShell
      eyebrow="Hồ sơ khách hàng,"
      title={loan.full_name}
      badge={loan.status}
      back="/quan-tri"
      staff
      logout
    >
      {query["da-luu"] === "1" && <p className="message success" role="status">Đã lưu hồ sơ thành công!</p>}
      <div className="actions">
        <Link className="button primary small" href={`/quan-tri/ho-so/${id}/sua`} prefetch={false}><Pencil size={13} /> Chỉnh sửa hồ sơ</Link>
        <Link className="button secondary small" href={`/quan-tri/ho-so/${id}?xem-truoc=1`} prefetch={false}><Eye size={13} /> Xem thử trang khách</Link>
        <DeleteLoan loan={{ id, version: loan.version, contract_code: loan.contract_code }} />
      </div>
      <ShareLoan id={loan.id} />
      <LoanDetails loan={loan} />
    </PageShell>
  );
}
