import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye, Pencil } from "lucide-react";
import { DeleteLoanButton } from "@/components/admin/delete-loan-button";
import { ShareLoanCard } from "@/components/admin/share-loan-card";
import { LoanDetails } from "@/components/customer/loan-details";
import { PageShell } from "@/components/ui/page-shell";
import { readLoan, requireStaff } from "@/lib/access";
import { ROUTES } from "@/lib/routes";

export const metadata = { title: "Chi tiết hồ sơ quản trị" };

export default async function AdminLoanPage({
  params,
  searchParams,
}: {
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
        back={ROUTES.adminLoan(id)}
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
      back={ROUTES.admin}
      staff
      logout
    >
      {query["da-luu"] === "1" && (
        <p className="message success" role="status">Đã lưu hồ sơ thành công!</p>
      )}
      <div className="loan-action-bar">
        <Link className="button primary small" href={ROUTES.adminEditLoan(id)} prefetch={false}>
          <Pencil size={13} />
          <span>Chỉnh sửa</span>
        </Link>
        <Link className="button secondary small" href={ROUTES.adminLoanPreview(id)} prefetch={false}>
          <Eye size={13} />
          <span>Xem thử</span>
        </Link>
        <DeleteLoanButton loan={{ id, version: loan.version, contract_code: loan.contract_code }} />
      </div>
      <ShareLoanCard id={loan.id} />
      <LoanDetails loan={loan} showAccountName />
    </PageShell>
  );
}
