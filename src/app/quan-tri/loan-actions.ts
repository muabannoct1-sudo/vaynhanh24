"use server";

import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/access";
import type { LoanInput, LoanSummary } from "@/lib/database";
import { isLoanId, maxQrBytes, normalizePhone, pageNumber, pageSize } from "@/lib/loans";
import { normalizeQrImage, parseLegacyLoan, parseLoanForm } from "@/lib/loan-validation";

type SaveResult = { error?: string };
type ImportResult = SaveResult & { summary?: string };
type SearchResult = {
  rows: LoanSummary[];
  page: number;
  search: string;
  error?: string;
};

const invalidImage = "Chọn ảnh PNG, JPG hoặc WebP tĩnh, dung lượng tối đa 512 KB.";
const conflict = "Hồ sơ đã thay đổi hoặc đã bị xóa. Tải lại trang trước khi thử lại.";

export async function saveLoan(_: SaveResult, form: FormData): Promise<SaveResult> {
  const supabase = await requireStaff(true);
  const parsed = parseLoanForm(form);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message.includes("Invalid input")
      ? "Kiểm tra lại các trường bắt buộc và số tiền."
      : parsed.error.issues[0]?.message ?? "Hồ sơ chưa hợp lệ." };
  }

  const id = form.get("id");
  const version = Number(form.get("version"));
  if (id && (!isLoanId(id) || !Number.isSafeInteger(version) || version < 1)) return { error: conflict };

  const file = form.get("qr_image");
  let qrImage: string | null | undefined;
  if (parsed.data.qr_mode === "auto") {
    qrImage = null;
  } else if (file instanceof File && file.size > 0) {
    if (file.size > maxQrBytes) return { error: invalidImage };
    qrImage = await normalizeQrImage(Buffer.from(await file.arrayBuffer()));
    if (!qrImage) return { error: invalidImage };
  } else {
    if (!isLoanId(id)) return { error: "Chọn ảnh mã QR để lưu hồ sơ." };
    const { data } = await supabase.from("loans").select("qr_mode,version").eq("id", id).maybeSingle();
    if (!data || data.version !== version) return { error: conflict };
    if (data.qr_mode !== "custom") return { error: "Chọn ảnh mã QR để lưu hồ sơ." };
  }

  const write = { ...parsed.data, ...(qrImage === undefined ? {} : { qr_image: qrImage }) };
  const operation = isLoanId(id)
    ? supabase.from("loans").update(write).eq("id", id).eq("version", version)
    : supabase.from("loans").insert(write);
  const { data, error } = await operation.select("id").maybeSingle();
  if (error?.code === "23505") return { error: "Mã hợp đồng đã tồn tại." };
  if (error) return { error: "Không thể lưu hồ sơ. Vui lòng thử lại." };
  if (!data) return { error: conflict };
  redirect(`/quan-tri/ho-so/${data.id}?da-luu=1`);
}

export async function deleteLoan(_: SaveResult, form: FormData): Promise<SaveResult> {
  const supabase = await requireStaff(true);
  const id = form.get("id");
  const version = Number(form.get("version"));
  if (!isLoanId(id) || !Number.isSafeInteger(version) || version < 1) return { error: conflict };

  const { data, error } = await supabase.from("loans").delete()
    .eq("id", id).eq("version", version).select("id").maybeSingle();
  if (error) return { error: "Không thể xóa hồ sơ. Vui lòng thử lại." };
  if (!data) return { error: conflict };
  redirect("/quan-tri");
}

export async function searchLoans(previous: SearchResult, form: FormData): Promise<SearchResult> {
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

export async function importLoans(_: ImportResult, form: FormData): Promise<ImportResult> {
  const supabase = await requireStaff(true);
  const file = form.get("legacy_file");
  if (!(file instanceof File) || !file.size || file.size > 1_500_000) {
    return { error: "Chọn tệp JSON tối đa 1,5 MB." };
  }

  let entries: unknown;
  try {
    entries = JSON.parse((await file.text()).replace(/^\uFEFF/u, ""));
  } catch {
    return { error: "Tệp không chứa JSON hợp lệ." };
  }
  if (!Array.isArray(entries) || entries.length === 0 || entries.length > 100) {
    return { error: "Tệp cần chứa một danh sách từ 1 đến 100 hồ sơ." };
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
      return { error: `Hồ sơ thứ ${index + 1} chưa hợp lệ. ${parsed?.loan.error?.issues[0]?.message ?? "Kiểm tra dữ liệu."}` };
    }
    const loan = parsed.loan.data;
    if (contracts.has(loan.contract_code)) return { error: `Trùng mã hợp đồng tại hồ sơ thứ ${index + 1}.` };
    contracts.add(loan.contract_code);

    let qrImage: string | null = null;
    if (loan.qr_mode === "custom") {
      const match = typeof parsed.qr === "string" && /^data:image\/(?:png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(parsed.qr);
      qrImage = match ? await normalizeQrImage(Buffer.from(match[1], "base64")) : null;
      if (!qrImage) return { error: `Ảnh QR ở hồ sơ thứ ${index + 1} chưa hợp lệ. ${invalidImage}` };
    }
    records.push({ ...loan, qr_image: qrImage });
  }

  if (records.length === 0) return { summary: "Tệp chỉ chứa hồ sơ mẫu. Không có hồ sơ nào được nhập." };
  const { data, error } = await supabase.from("loans")
    .upsert(records, { onConflict: "contract_code", ignoreDuplicates: true }).select("id");
  if (error) return { error: "Không thể nhập hồ sơ. Dữ liệu trong tệp chưa được lưu." };
  return { summary: `Đã nhập ${data.length} hồ sơ. Bỏ qua ${skipped + records.length - data.length} hồ sơ mẫu hoặc trùng mã.` };
}
