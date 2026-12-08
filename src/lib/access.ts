import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getCustomerLookup } from "./customer-lookup";
import { isLoanId, loanColumns } from "./loans";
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
  if (!staff) redirect("/quan-tri/dang-nhap");
  if (!staff.hasMfa) redirect("/quan-tri/xac-thuc");
  return staff.supabase;
}

export async function requireCustomer(loanId?: string) {
  const session = await getCustomerLookup();
  if (!session || (loanId && session.loanId && loanId !== session.loanId)) {
    redirect(loanId ? `/?ho-so=${loanId}` : "/");
  }
  return session;
}

export async function readLoan(supabase: Supabase, id: string) {
  if (!isLoanId(id)) notFound();
  const { data, error } = await supabase.from("loans").select(loanColumns).eq("id", id).maybeSingle();
  if (error) throw new Error("Không thể tải hồ sơ.");
  return data;
}
