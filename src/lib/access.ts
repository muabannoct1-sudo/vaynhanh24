import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getCustomerLookup } from "./customer-lookup";
import { isLoanId, loanColumns, payableAmount } from "./loans";
import { ROUTES } from "./routes";
import { supabaseConfig } from "./supabase/config";
import { getStaff, type getSupabase } from "./supabase/server";

type Supabase = NonNullable<Awaited<ReturnType<typeof getSupabase>>>;

export async function authFormProps() {
  return {
    enabled: Boolean(supabaseConfig()),
    siteKey: process.env.TURNSTILE_SITE_KEY,
    nonce: (await headers()).get("x-nonce") ?? undefined,
  };
}

export async function requireStaff(canWrite = false) {
  const staff = await getStaff(canWrite);
  if (!staff) redirect(ROUTES.adminLogin);
  if (staff.needsMfa) redirect(ROUTES.adminMfa);
  return staff.supabase;
}

export async function requireCustomer(loanId?: string) {
  const session = await getCustomerLookup();
  if (!session || (loanId && session.loanId && loanId !== session.loanId)) {
    redirect(loanId ? ROUTES.homeWithLoan(loanId) : ROUTES.home);
  }
  return session;
}

export async function readLoan(supabase: Supabase, id: string) {
  if (!isLoanId(id)) notFound();
  const { data, error } = await supabase.from("loans").select(loanColumns).eq("id", id).maybeSingle();
  if (error) throw new Error("Không thể tải hồ sơ.");
  return data;
}

export type LoanStats = {
  totalCount: number;
  totalDueAmount: number;
  urgentCount: number;
};

export async function readLoanStats(supabase: Supabase): Promise<LoanStats> {
  const { data, count, error } = await supabase.from("loans").select("status,pay_amount", { count: "exact" });
  if (error || !data) {
    return { totalCount: 0, totalDueAmount: 0, urgentCount: 0 };
  }
  let totalDueAmount = 0;
  let urgentCount = 0;
  for (const loan of data) {
    totalDueAmount += payableAmount(loan);
    if (loan.status === "Sắp đến hạn" || loan.status === "Chờ thanh toán kỳ này") {
      urgentCount += 1;
    }
  }
  return { totalCount: count ?? data.length, totalDueAmount, urgentCount };
}

export async function readBankAccounts(supabase: Supabase) {
  const { data, error } = await supabase
    .from("bank_accounts")
    .select("id,label,bank_code,bank_name,account_no,account_name,is_default")
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return { accounts: [], unavailable: true };
  }
  return { accounts: data, unavailable: false };
}
