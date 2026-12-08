"use server";

import { redirect } from "next/navigation";
import { clearCustomerLookup, startCustomerLookup } from "@/lib/customer-lookup";
import { displayPhone, isLoanId, normalizePhone } from "@/lib/loans";
import { ROUTES } from "@/lib/routes";

export type LookupActionState = { error?: string; phone?: string };

const LOOKUP_ERROR_MESSAGES = {
  unavailable: "Dịch vụ tra cứu chưa sẵn sàng. Vui lòng thử lại sau.",
  limited: "Bạn đã tra cứu nhiều lần. Vui lòng đợi vài phút rồi thử lại.",
  missing: "Không tìm thấy hồ sơ khớp với số điện thoại này.",
} as const;

export async function lookupLoan(_: LookupActionState, form: FormData): Promise<LookupActionState> {
  const phone = normalizePhone(form.get("phone"));
  if (!phone) return { error: "Nhập số điện thoại đã đăng ký với hồ sơ." };

  const requestedId = form.get("loanId");
  const loanId = isLoanId(requestedId) ? requestedId : null;
  const result = await startCustomerLookup(phone, loanId);
  if (result.status === "found") {
    redirect(result.loanId ? ROUTES.customerLoan(result.loanId) : ROUTES.customerLoans);
  }

  return { error: LOOKUP_ERROR_MESSAGES[result.status], phone: displayPhone(phone) };
}

export async function leaveLookup() {
  await clearCustomerLookup();
  redirect(ROUTES.home);
}
