import { PageShell, Pagination, Panel } from "@/components/layout";
import { LoanList } from "@/components/loan-list";
import { requireCustomer } from "@/lib/access";
import { pageNumber, pageSize } from "@/lib/loans";

export const metadata = { title: "Hồ sơ của tôi" };

export default async function CustomerLoans({ searchParams }: { searchParams: Promise<{ trang?: string }> }) {
  const [{ supabase, phone }, params] = await Promise.all([requireCustomer(), searchParams]);
  const page = pageNumber(params.trang);
  const start = (page - 1) * pageSize;
  const { data, error } = await supabase.from("loans")
    .select("id,contract_code,full_name,phone,status,pay_amount").eq("phone", phone)
    .order("created_at", { ascending: false }).order("id", { ascending: false }).range(start, start + pageSize);
  if (error) throw new Error("Không thể tải danh sách hồ sơ.");

  return (
    <PageShell title="Hồ sơ của tôi" logout>
      <Panel title="Danh sách hợp đồng">
        <LoanList loans={data.slice(0, pageSize)} />
        <Pagination href="/ho-so" page={page} hasNext={data.length > pageSize} />
      </Panel>
    </PageShell>
  );
}
