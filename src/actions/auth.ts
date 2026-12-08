"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/access";
import { isLoanId } from "@/lib/loans";
import { ROUTES } from "@/lib/routes";
import { getStaff, getSupabase } from "@/lib/supabase/server";

export type AuthActionState = { error?: string; success?: string };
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
  if (staff.mfaEnabled) redirect(ROUTES.adminMfa);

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
  if (staff.mfaEnabled && staff.hasMfa) redirect(ROUTES.admin);

  const factorId = form.get("factorId");
  const code = String(form.get("code") ?? "").trim();
  if (!isLoanId(factorId) || !/^\d{6}$/.test(code)) {
    return { error: "Nhập mã xác thực gồm 6 chữ số." };
  }

  const { error } = await staff.supabase.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) return { error: INVALID_CODE };

  revalidatePath(ROUTES.admin);
  revalidatePath(ROUTES.adminMfa);
  redirect(ROUTES.admin);
}

export async function disableMfa(): Promise<AuthActionState> {
  const staff = await getStaff(true);
  if (!staff) redirect(ROUTES.adminLogin);
  if (!staff.mfaEnabled) redirect(ROUTES.adminMfa);
  if (!staff.hasMfa) {
    return { error: "Cần xác minh mã 2 lớp trước khi tắt tính năng này." };
  }

  const auth = staff.supabase.auth.mfa;
  const current = await auth.listFactors();
  if (current.error) return UNAVAILABLE;

  const verifiedFactors = current.data.all.filter((factor) => factor.status === "verified");
  for (const factor of verifiedFactors) {
    const removed = await auth.unenroll({ factorId: factor.id });
    if (removed.error) return { error: "Không thể tắt xác thực hai lớp. Vui lòng thử lại." };
  }

  await staff.supabase.auth.refreshSession();
  revalidatePath(ROUTES.admin);
  revalidatePath(ROUTES.adminAccount);
  revalidatePath(ROUTES.adminMfa);
  redirect(ROUTES.adminAccount);
}

async function resolveEmailRedirect(path: string) {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  if (!host) return undefined;
  const proto = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  if (proto !== "http" && proto !== "https") return undefined;
  return `${proto}://${host}${path}`;
}

export async function updateStaffEmail(
  _: AuthActionState,
  form: FormData,
): Promise<AuthActionState> {
  const supabase = await requireStaff(true);
  const nextEmail = String(form.get("email") ?? "").trim().toLowerCase();
  const parsed = z.email().max(254).safeParse(nextEmail);
  if (!parsed.success) {
    return { error: "Nhập địa chỉ email (Gmail) hợp lệ." };
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return { error: "Không thể xác định tài khoản hiện tại. Vui lòng đăng nhập lại." };
  }
  if (userData.user.email?.toLowerCase() === nextEmail) {
    return { error: "Email mới đang trùng với email hiện tại." };
  }

  const emailRedirectTo = await resolveEmailRedirect(ROUTES.adminAccount);
  const { error } = await supabase.auth.updateUser(
    { email: nextEmail },
    emailRedirectTo ? { emailRedirectTo } : undefined,
  );
  if (error) {
    return { error: "Không thể đổi email. Email có thể đã được sử dụng hoặc chưa hợp lệ." };
  }

  revalidatePath(ROUTES.adminAccount);
  return {
    success: `Đã gửi yêu cầu đổi email sang ${nextEmail}. Vui lòng kiểm tra hộp thư (cả email cũ và mới nếu Supabase yêu cầu xác nhận) để hoàn tất.`,
  };
}

export async function updateStaffPassword(
  _: AuthActionState,
  form: FormData,
): Promise<AuthActionState> {
  const supabase = await requireStaff(true);
  const newPassword = String(form.get("new_password") ?? "");
  const confirmPassword = String(form.get("confirm_password") ?? "");

  if (newPassword.trim().length < 8 || newPassword.length > 256) {
    return { error: "Mật khẩu mới phải có từ 8 đến 256 ký tự (không chỉ gồm khoảng trắng)." };
  }
  if (newPassword !== confirmPassword) {
    return { error: "Mật khẩu xác nhận không khớp." };
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    return { error: "Không thể đổi mật khẩu. Vui lòng chọn mật khẩu mạnh hơn và thử lại." };
  }

  // Revoke other active sessions after a password change.
  await supabase.auth.signOut({ scope: "others" });

  revalidatePath(ROUTES.adminAccount);
  return { success: "Đã cập nhật mật khẩu thành công và đăng xuất các thiết bị khác!" };
}

export async function signOut(form: FormData) {
  const supabase = await getSupabase(true);
  const result = await supabase?.auth.signOut({ scope: "local" });
  if (result?.error) throw new Error("Không thể đăng xuất. Vui lòng thử lại.");
  redirect(form.get("staff") === "1" ? ROUTES.adminLogin : ROUTES.home);
}
