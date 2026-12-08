"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/access";
import { parseBankAccountForm } from "@/lib/bank-validation";
import type { BankAccount } from "@/lib/database";
import { isLoanId } from "@/lib/loans";
import { ROUTES } from "@/lib/routes";

export type BankAccountActionResult = {
  error?: string;
  success?: string;
  account?: BankAccount;
};

export async function createBankAccount(
  _: BankAccountActionResult,
  form: FormData,
): Promise<BankAccountActionResult> {
  const supabase = await requireStaff(true);
  const parsed = parseBankAccountForm(form);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Thông tin ngân hàng chưa hợp lệ." };
  }

  // Insert first so a failed insert never clears the existing default bank account.
  const { data, error } = await supabase
    .from("bank_accounts")
    .insert(parsed.data)
    .select("id,label,bank_code,bank_name,account_no,account_name,is_default")
    .maybeSingle();

  if (error || !data) {
    return { error: "Không thể lưu tài khoản ngân hàng. Hãy chắc chắn đã chạy migration mới nhất trên Supabase." };
  }

  if (data.is_default) {
    await supabase
      .from("bank_accounts")
      .update({ is_default: false })
      .eq("is_default", true)
      .neq("id", data.id);
  }

  revalidatePath(ROUTES.admin);
  revalidatePath(ROUTES.adminBanks);
  revalidatePath(ROUTES.adminNewLoan);
  return { success: `Đã lưu tài khoản ${data.bank_name} (${data.account_no}).`, account: data };
}

export async function setDefaultBankAccount(form: FormData): Promise<{ error?: string }> {
  const supabase = await requireStaff(true);
  const id = form.get("id");
  if (!isLoanId(id)) return { error: "Tài khoản không hợp lệ." };

  // Promote target first so an invalid/deleted ID never leaves zero defaults.
  const { data, error } = await supabase
    .from("bank_accounts")
    .update({ is_default: true })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error || !data) return { error: "Không thể đặt làm mặc định. Vui lòng thử lại." };

  await supabase
    .from("bank_accounts")
    .update({ is_default: false })
    .eq("is_default", true)
    .neq("id", data.id);

  revalidatePath(ROUTES.admin);
  revalidatePath(ROUTES.adminBanks);
  revalidatePath(ROUTES.adminNewLoan);
  return {};
}

export async function deleteBankAccount(form: FormData): Promise<{ error?: string }> {
  const supabase = await requireStaff(true);
  const id = form.get("id");
  if (!isLoanId(id)) return { error: "Tài khoản không hợp lệ." };

  const { data, error } = await supabase
    .from("bank_accounts")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error || !data) return { error: "Không thể xóa tài khoản. Vui lòng thử lại." };

  revalidatePath(ROUTES.admin);
  revalidatePath(ROUTES.adminBanks);
  revalidatePath(ROUTES.adminNewLoan);
  return {};
}
