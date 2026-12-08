"use server";

import { redirect } from "next/navigation";
import { isLoanId, normalizePhone } from "@/lib/loans";
import { getStaff, getSupabase } from "@/lib/supabase/server";

type AuthState = { error?: string; phone?: string };
type MfaState = {
  error?: string;
  setup?: { id: string; secret: string; qr: string };
};

const unavailable = { error: "Dịch vụ đăng nhập chưa sẵn sàng. Vui lòng thử lại sau." };
const invalidCode = "Mã xác thực không đúng hoặc đã hết hạn. Vui lòng thử lại.";

function captcha(form: FormData) {
  const token = form.get("captcha");
  return typeof token === "string" && token.length <= 2048 ? token : "";
}

export async function sendSms(_: AuthState, form: FormData): Promise<AuthState> {
  const phone = normalizePhone(form.get("phone"));
  if (!phone) return { error: "Nhập số di động Việt Nam đã đăng ký với hồ sơ." };

  const captchaToken = captcha(form);
  if (process.env.TURNSTILE_SITE_KEY && !captchaToken) return { error: "Vui lòng hoàn thành bước xác minh." };
  const supabase = await getSupabase(true);
  if (!supabase) return unavailable;

  const { error } = await supabase.auth.signInWithOtp({
    phone: "+" + phone,
    options: { captchaToken, channel: "sms" },
  });
  if (error) {
    return { error: "Chưa gửi được mã SMS. Kiểm tra số điện thoại và thử lại sau ít phút.", phone };
  }
  return { phone };
}

export async function verifySms(_: AuthState, form: FormData): Promise<AuthState> {
  const phone = normalizePhone(form.get("phone"));
  const token = String(form.get("code") ?? "").trim();
  if (!phone || !/^\d{6}$/.test(token)) return { error: "Nhập mã SMS gồm 6 chữ số." };
  const supabase = await getSupabase(true);
  if (!supabase) return unavailable;

  const { error } = await supabase.auth.verifyOtp({ phone: "+" + phone, token, type: "sms" });
  if (error) return { error: invalidCode };

  const loanId = form.get("loanId");
  redirect(isLoanId(loanId) ? `/ho-so/${loanId}` : "/ho-so");
}

export async function signInStaff(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || email.length > 254 || !password || password.length > 256) {
    return { error: "Kiểm tra lại email và mật khẩu." };
  }
  const captchaToken = captcha(form);
  if (process.env.TURNSTILE_SITE_KEY && !captchaToken) return { error: "Vui lòng hoàn thành bước xác minh." };
  const supabase = await getSupabase(true);
  if (!supabase) return unavailable;

  const { error } = await supabase.auth.signInWithPassword({ email, password, options: { captchaToken } });
  if (error) return { error: "Không thể đăng nhập bằng thông tin đã nhập." };

  const staff = await supabase.rpc("is_staff");
  if (!staff.data) {
    await supabase.auth.signOut({ scope: "local" });
    return { error: "Không thể đăng nhập bằng thông tin đã nhập." };
  }
  redirect("/quan-tri");
}

export async function enrollMfa(): Promise<MfaState> {
  const staff = await getStaff(true);
  if (!staff) redirect("/quan-tri/dang-nhap");
  if (staff.hasMfa) redirect("/quan-tri");

  const auth = staff.supabase.auth.mfa;
  const current = await auth.listFactors();
  if (current.error) return unavailable;
  if (current.data.totp.length) redirect("/quan-tri/xac-thuc");

  for (const factor of current.data.all.filter((item) => item.factor_type === "totp" && item.status === "unverified")) {
    const removed = await auth.unenroll({ factorId: factor.id });
    if (removed.error) return { error: "Không thể làm mới thiết lập. Vui lòng tải lại trang." };
  }

  const { data, error } = await auth.enroll({ factorType: "totp", issuer: "VayNhanh24" });
  if (error) return { error: "Không thể thiết lập xác thực. Vui lòng thử lại." };
  return { setup: { id: data.id, secret: data.totp.secret, qr: data.totp.qr_code } };
}

export async function verifyMfa(_: MfaState, form: FormData): Promise<MfaState> {
  const staff = await getStaff(true);
  if (!staff) redirect("/quan-tri/dang-nhap");
  if (staff.hasMfa) redirect("/quan-tri");

  const factorId = form.get("factorId");
  const code = String(form.get("code") ?? "").trim();
  if (!isLoanId(factorId) || !/^\d{6}$/.test(code)) return { error: "Nhập mã xác thực gồm 6 chữ số." };

  const { error } = await staff.supabase.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) return { error: invalidCode };
  redirect("/quan-tri");
}

export async function signOut(form: FormData) {
  const supabase = await getSupabase(true);
  const result = await supabase?.auth.signOut({ scope: "local" });
  if (result?.error) throw new Error("Không thể đăng xuất. Vui lòng thử lại.");
  redirect(form.get("staff") === "1" ? "/quan-tri/dang-nhap" : "/");
}
