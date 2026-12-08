import { notFound } from "next/navigation";
import { PageShell } from "@/components/layout";
import { LoanEditor } from "@/components/loan-editor";
import { readLoan, requireStaff } from "@/lib/access";

export const metadata = { title: "Chỉnh sửa hồ sơ" };

export default async function EditLoan({ params }: { params: Promise<{ id: string }> }) {
  const [supabase, { id }] = await Promise.all([requireStaff(), params]);
  const loan = await readLoan(supabase, id);
  if (!loan) notFound();

  return (
    <PageShell title="Chỉnh sửa hồ sơ" subtitle={loan.contract_code} back={`/quan-tri/ho-so/${id}`} staff logout>
      <LoanEditor loan={loan} />
    </PageShell>
  );
}
