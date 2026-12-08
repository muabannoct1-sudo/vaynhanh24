import { PageShell } from "@/components/layout";
import { LoanEditor } from "@/components/loan-editor";
import { requireStaff } from "@/lib/access";

export const metadata = { title: "Tạo hồ sơ" };

export default async function CreateLoan() {
  await requireStaff();
  return (
    <PageShell title="Tạo hồ sơ" back="/quan-tri" staff logout>
      <LoanEditor />
    </PageShell>
  );
}
