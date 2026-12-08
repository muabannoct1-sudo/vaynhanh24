import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { isLoanId, loanColumns, normalizePhone } from "./loans";
import { supabaseConfig } from "./supabase/config";
import { getSession, getStaff, type getSupabase } from "./supabase/server";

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
  const { claims, supabase } = await getSession();
  const phone = normalizePhone(claims?.phone);
  if (!phone || !supabase) redirect(loanId ? `/?ho-so=${loanId}` : "/");
  return { phone, supabase };
}

export async function readLoan(supabase: Supabase, id: string, phone?: string) {
  if (!isLoanId(id)) notFound();
  const query = supabase.from("loans").select(loanColumns).eq("id", id);
  if (phone) query.eq("phone", phone);
  const { data, error } = await query.maybeSingle();
  if (error) throw new Error("Không thể tải hồ sơ.");
  return data;
}
