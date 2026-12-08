"use server";

import { redirect } from "next/navigation";
import { isLoanId } from "@/lib/loans";
import { ROUTES } from "@/lib/routes";
import { getStaff, getSupabase } from "@/lib/supabase/server";

export type AuthActionState = { error?: string };
export type MfaActionState = {
  error?: string;
  setup?: { id: string; secret: string; qr: string };
};

const UNAVAILABLE = { error: "Dịch vụ đăng nhập chưa sẵn sàng. Vui lòng thử lại sau." };
const INVALID_CODE = "Mã xác thực không đúng hoặc đã hết hạn. Vui lòng thử lại.";

function readCaptchaToken(form: FormData) {
  const token = form.get("captcha");
  return typeof token === "string" && token.length <= 2048 ? token : "";
}

export async function signInStaff(_: AuthActionState, form: FormData): Promise<AuthActionState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || email.length > 254 || !password || password.length > 256) {
    return { error: "Kiểm tra lại email và mật khẩu." };
  }

  const captchaToken = readCaptchaToken(form);
  if (process.env.TURNSTILE_SITE_KEY && !captchaToken) {
    return { error: "Vui lòng hoàn thành bước xác minh." };
  }

  const supabase = await getSupabase(true);
  if (!supabase) return UNAVAILABLE;

  const { error } = await supabase.auth.signInWithPassword({ email, password, options: { captchaToken } });
  if (error) return { error: "Không thể đăng nhập bằng thông tin đã nhập." };

  const staff = await supabase.rpc("is_staff");
  if (!staff.data) {
    await supabase.auth.signOut({ scope: "local" });
    return { error: "Không thể đăng nhập bằng thông tin đã nhập." };
  }
  redirect(ROUTES.admin);
}

export async function enrollMfa(): Promise<MfaActionState> {
  const staff = await getStaff(true);
  if (!staff) redirect(ROUTES.adminLogin);
  if (staff.hasMfa) redirect(ROUTES.admin);

  const auth = staff.supabase.auth.mfa;
  const current = await auth.listFactors();
  if (current.error) return UNAVAILABLE;
  if (current.data.totp.length) redirect(ROUTES.adminMfa);

  const staleFactors = current.data.all.filter(
    (item) => item.factor_type === "totp" && item.status === "unverified",
  );
  for (const factor of staleFactors) {
    const removed = await auth.unenroll({ factorId: factor.id });
    if (removed.error) return { error: "Không thể làm mới thiết lập. Vui lòng tải lại trang." };
  }

  const { data, error } = await auth.enroll({ factorType: "totp", issuer: "VayNhanh24" });
  if (error) return { error: "Không thể thiết lập xác thực. Vui lòng thử lại." };
  return { setup: { id: data.id, secret: data.totp.secret, qr: data.totp.qr_code } };
}

export async function verifyMfa(_: MfaActionState, form: FormData): Promise<MfaActionState> {
  const staff = await getStaff(true);
  if (!staff) redirect(ROUTES.adminLogin);
  if (staff.hasMfa) redirect(ROUTES.admin);

  const factorId = form.get("factorId");
  const code = String(form.get("code") ?? "").trim();
  if (!isLoanId(factorId) || !/^\d{6}$/.test(code)) {
    return { error: "Nhập mã xác thực gồm 6 chữ số." };
  }

  const { error } = await staff.supabase.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) return { error: INVALID_CODE };
  redirect(ROUTES.admin);
}

export async function signOut(form: FormData) {
  const supabase = await getSupabase(true);
  const result = await supabase?.auth.signOut({ scope: "local" });
  if (result?.error) throw new Error("Không thể đăng xuất. Vui lòng thử lại.");
  redirect(form.get("staff") === "1" ? ROUTES.adminLogin : ROUTES.home);
}
