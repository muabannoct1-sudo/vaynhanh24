"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/access";
import type { LoanSummary } from "@/lib/database";
import { isLoanId, maxQrBytes, normalizePhone, pageNumber, statuses } from "@/lib/loans";
import { normalizeQrImage, parseLoanForm } from "@/lib/loan-validation";
import { ROUTES } from "@/lib/routes";

export type LoanFilter = "all" | "due" | "urgent" | "settled";
export type LoanActionResult = { error?: string };
export type QuickDeleteResult = { deletedId?: string; error?: string };
export type QuickStatusResult = { id?: string; status?: string; error?: string };
export type SearchLoansResult = {
  rows: LoanSummary[];
  total?: number;
  page: number;
  search: string;
  filter: LoanFilter;
  error?: string;
};

const VALID_FILTERS: ReadonlySet<string> = new Set<LoanFilter>(["all", "due", "urgent", "settled"]);

function parseFilter(value: unknown): LoanFilter {
  return typeof value === "string" && VALID_FILTERS.has(value) ? (value as LoanFilter) : "all";
}

const INVALID_IMAGE = "Chọn ảnh PNG, JPG hoặc WebP tĩnh, dung lượng tối đa 512 KB.";
const CONFLICT = "Hồ sơ đã thay đổi hoặc đã bị xóa. Tải lại trang trước khi thử lại.";

export async function saveLoan(_: LoanActionResult, form: FormData): Promise<LoanActionResult> {
  const supabase = await requireStaff(true);
  const parsed = parseLoanForm(form);
  if (!parsed.success) {
    const firstMessage = parsed.error.issues[0]?.message;
    return {
      error: firstMessage?.includes("Invalid input")
        ? "Kiểm tra lại các trường bắt buộc và số tiền."
        : firstMessage ?? "Hồ sơ chưa hợp lệ.",
    };
  }

  const id = form.get("id");
  const version = Number(form.get("version"));
  if (id && (!isLoanId(id) || !Number.isSafeInteger(version) || version < 1)) {
    return { error: CONFLICT };
  }

  const file = form.get("qr_image");
  let qrImage: string | null | undefined;
  if (parsed.data.qr_mode === "auto") {
    qrImage = null;
  } else if (file instanceof File && file.size > 0) {
    if (file.size > maxQrBytes) return { error: INVALID_IMAGE };
    qrImage = await normalizeQrImage(Buffer.from(await file.arrayBuffer()));
    if (!qrImage) return { error: INVALID_IMAGE };
  } else {
    if (!isLoanId(id)) return { error: "Chọn ảnh mã QR để lưu hồ sơ." };
    const { data } = await supabase.from("loans").select("qr_mode,version").eq("id", id).maybeSingle();
    if (!data || data.version !== version) return { error: CONFLICT };
    if (data.qr_mode !== "custom") return { error: "Chọn ảnh mã QR để lưu hồ sơ." };
  }

  const write = { ...parsed.data, ...(qrImage === undefined ? {} : { qr_image: qrImage }) };
  const operation = isLoanId(id)
    ? supabase.from("loans").update(write).eq("id", id).eq("version", version)
    : supabase.from("loans").insert(write);
  const { data, error } = await operation.select("id").maybeSingle();
  if (error?.code === "23505") return { error: "Mã hợp đồng đã tồn tại." };
  if (error) return { error: "Không thể lưu hồ sơ. Vui lòng thử lại." };
  if (!data) return { error: CONFLICT };

  revalidatePath(ROUTES.admin);
  revalidatePath(ROUTES.customerLoan(data.id));
  redirect(ROUTES.adminLoanSaved(data.id));
}

export async function deleteLoan(_: LoanActionResult, form: FormData): Promise<LoanActionResult> {
  const supabase = await requireStaff(true);
  const id = form.get("id");
  const version = Number(form.get("version"));
  if (!isLoanId(id) || !Number.isSafeInteger(version) || version < 1) {
    return { error: CONFLICT };
  }

  const { data, error } = await supabase
    .from("loans")
    .delete()
    .eq("id", id)
    .eq("version", version)
    .select("id")
    .maybeSingle();

  if (error) return { error: "Không thể xóa hồ sơ. Vui lòng thử lại." };
  if (!data) return { error: CONFLICT };

  revalidatePath(ROUTES.admin);
  revalidatePath(ROUTES.customerLoan(id));
  redirect(ROUTES.admin);
}

export async function quickDeleteLoan(form: FormData): Promise<QuickDeleteResult> {
  const supabase = await requireStaff(true);
  const id = form.get("id");
  const contractCode = typeof form.get("contract_code") === "string"
    ? String(form.get("contract_code")).trim()
    : "";
  if (!isLoanId(id) || !contractCode || contractCode.length > 60) {
    return { error: CONFLICT };
  }

  const { data, error } = await supabase
    .from("loans")
    .delete()
    .eq("id", id)
    .eq("contract_code", contractCode)
    .select("id")
    .maybeSingle();

  if (error) return { error: "Không thể xóa hồ sơ. Vui lòng thử lại." };
  if (!data) return { error: CONFLICT };

  revalidatePath(ROUTES.admin);
  revalidatePath(ROUTES.customerLoan(id));
  return { deletedId: data.id };
}

export async function quickUpdateLoanStatus(form: FormData): Promise<QuickStatusResult> {
  const supabase = await requireStaff(true);
  const id = form.get("id");
  const status = typeof form.get("status") === "string" ? String(form.get("status")) : "";

  if (!isLoanId(id) || !(statuses as readonly string[]).includes(status)) {
    return { error: "Trạng thái hoặc hồ sơ không hợp lệ." };
  }

  const { data, error } = await supabase
    .from("loans")
    .update({ status })
    .eq("id", id)
    .select("id,status")
    .maybeSingle();

  if (error || !data) {
    return { error: "Không thể cập nhật trạng thái. Vui lòng thử lại." };
  }

  revalidatePath(ROUTES.admin);
  revalidatePath(ROUTES.adminLoan(id));
  revalidatePath(ROUTES.customerLoan(id));
  return { id: data.id, status: data.status };
}

export async function searchLoans(form: FormData): Promise<SearchLoansResult | { error: string }> {
  const supabase = await requireStaff(true);
  const raw = form.get("q");
  if (typeof raw !== "string" || raw.length > 80 || raw.includes("\0")) {
    return { error: "Từ khóa không hợp lệ hoặc dài quá 80 ký tự." };
  }

  const page = pageNumber(form.get("page"));
  const search = raw.trim().normalize("NFC");
  const filter = parseFilter(form.get("filter"));
  const { data, error } = await supabase.rpc("admin_loan_page", {
    keyword: normalizePhone(search) ?? search,
    status_filter: filter,
    page_no: page,
  });
  if (error) return { error: "Không thể tìm hồ sơ. Vui lòng thử lại." };

  const rows = data.map(({ id, contract_code, full_name, phone, status, pay_amount }) => ({
    id, contract_code, full_name, phone, status, pay_amount,
  }));
  return { rows, total: data[0]?.match_count ?? 0, page, search, filter };
}
