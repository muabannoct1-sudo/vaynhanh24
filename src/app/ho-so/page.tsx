import { CustomerLoanList } from "@/components/customer/loan-list";
import { PageShell } from "@/components/ui/page-shell";
import { Pagination } from "@/components/ui/pagination";
import { Panel } from "@/components/ui/panel";
import { requireCustomer } from "@/lib/access";
import { customerLoans } from "@/lib/customer-lookup";
import { pageNumber, pageSize } from "@/lib/loans";
import { ROUTES } from "@/lib/routes";

export const metadata = { title: "Hồ sơ của tôi" };

export default async function CustomerLoansPage({
  searchParams,
}: {
  searchParams: Promise<{ trang?: string }>;
}) {
  const [session, params] = await Promise.all([requireCustomer(), searchParams]);
  const page = pageNumber(params.trang);
  const start = (page - 1) * pageSize;
  const { data, error } = await customerLoans(session, undefined, start)
    .select("id,contract_code,full_name,phone,status,pay_amount");
  if (error) throw new Error("Không thể tải danh sách hồ sơ.");

  return (
    <PageShell eyebrow="Xin chào khách hàng," title="Hồ sơ của tôi" logout>
      <Panel title="Danh sách hợp đồng">
        <CustomerLoanList loans={data.slice(0, pageSize)} />
        <Pagination href={ROUTES.customerLoans} page={page} hasNext={data.length > pageSize} />
      </Panel>
    </PageShell>
  );
}
