import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getCustomerLookup } from "./customer-lookup";
import { isLoanId, loanColumns } from "./loans";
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

export async function readDashboardStats(supabase: Supabase) {
  const { data, error } = await supabase.rpc("admin_dashboard_stats").single();
  if (error || !data) throw new Error("Không thể tải thống kê quản trị.");
  return {
    loans: {
      totalCount: data.total_count,
      totalDueAmount: data.total_due_amount,
      urgentCount: data.urgent_count,
    } satisfies LoanStats,
    bankCount: data.bank_count,
  };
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
