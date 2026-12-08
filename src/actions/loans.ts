"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/access";
import type { LoanInput, LoanSummary } from "@/lib/database";
import { isLoanId, maxQrBytes, normalizePhone, pageNumber, pageSize } from "@/lib/loans";
import { normalizeQrImage, parseLegacyLoan, parseLoanForm } from "@/lib/loan-validation";
import { ROUTES } from "@/lib/routes";

export type LoanActionResult = { error?: string };
export type QuickDeleteResult = { deletedId?: string; error?: string };
export type ImportLoansResult = LoanActionResult & { summary?: string };
export type SearchLoansResult = {
  rows: LoanSummary[];
  page: number;
  search: string;
  error?: string;
};

const INVALID_IMAGE = "Chọn ảnh PNG, JPG hoặc WebP tĩnh, dung lượng tối đa 512 KB.";
const CONFLICT = "Hồ sơ đã thay đổi hoặc đã bị xóa. Tải lại trang trước khi thử lại.";
const MAX_IMPORT_BYTES = 1_500_000;
const MAX_IMPORT_ROWS = 100;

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

export async function searchLoans(previous: SearchLoansResult, form: FormData): Promise<SearchLoansResult> {
  const supabase = await requireStaff(true);
  const page = pageNumber(form.get("page"));
  const search = String(form.get("q") ?? "").trim().slice(0, 80);
  const { data, error } = await supabase.rpc("search_loans", {
    search_text: normalizePhone(search) ?? search,
    start_at: (page - 1) * pageSize,
  });
  if (error) return { ...previous, error: "Không thể tìm hồ sơ. Vui lòng thử lại." };
  return { rows: data, page, search };
}

export async function importLoans(_: ImportLoansResult, form: FormData): Promise<ImportLoansResult> {
  const supabase = await requireStaff(true);
  const file = form.get("legacy_file");
  if (!(file instanceof File) || !file.size || file.size > MAX_IMPORT_BYTES) {
    return { error: "Chọn tệp JSON tối đa 1,5 MB." };
  }

  let entries: unknown;
  try {
    entries = JSON.parse((await file.text()).replace(/^\uFEFF/u, ""));
  } catch {
    return { error: "Tệp không chứa JSON hợp lệ." };
  }
  if (!Array.isArray(entries) || entries.length === 0 || entries.length > MAX_IMPORT_ROWS) {
    return { error: `Tệp cần chứa một danh sách từ 1 đến ${MAX_IMPORT_ROWS} hồ sơ.` };
  }

  const records: (LoanInput & { qr_image: string | null })[] = [];
  const contracts = new Set<string>();
  let skipped = 0;

  for (const [index, entry] of entries.entries()) {
    const parsed = parseLegacyLoan(entry);
    if (parsed && "sample" in parsed) {
      skipped++;
      continue;
    }
    if (!parsed?.loan.success) {
      const issue = parsed?.loan.error?.issues[0]?.message ?? "Kiểm tra dữ liệu.";
      return { error: `Hồ sơ thứ ${index + 1} chưa hợp lệ. ${issue}` };
    }
    const loan = parsed.loan.data;
    if (contracts.has(loan.contract_code)) {
      return { error: `Trùng mã hợp đồng tại hồ sơ thứ ${index + 1}.` };
    }
    contracts.add(loan.contract_code);

    let qrImage: string | null = null;
    if (loan.qr_mode === "custom") {
      const match = typeof parsed.qr === "string"
        && /^data:image\/(?:png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(parsed.qr);
      qrImage = match ? await normalizeQrImage(Buffer.from(match[1], "base64")) : null;
      if (!qrImage) return { error: `Ảnh QR ở hồ sơ thứ ${index + 1} chưa hợp lệ. ${INVALID_IMAGE}` };
    }
    records.push({ ...loan, qr_image: qrImage });
  }

  if (records.length === 0) {
    return { summary: "Tệp chỉ chứa hồ sơ mẫu. Không có hồ sơ nào được nhập." };
  }

  const { data, error } = await supabase
    .from("loans")
    .upsert(records, { onConflict: "contract_code", ignoreDuplicates: true })
    .select("id");
  if (error) return { error: "Không thể nhập hồ sơ. Dữ liệu trong tệp chưa được lưu." };

  revalidatePath(ROUTES.admin);
  return {
    summary: `Đã nhập ${data.length} hồ sơ. Bỏ qua ${skipped + records.length - data.length} hồ sơ mẫu hoặc trùng mã.`,
  };
}
