import "server-only";
import sharp from "sharp";
import { z } from "zod";
import { getBankBin, maxAmount, maxQrAccount, maxQrBytes, maxQrNote, normalizePhone, statuses } from "./loans";
import { validQrNote } from "./vietqr";

const text = (label: string, max: number, min = 0) => z.string()
  .trim()
  .min(min, `Nhập ${label}.`)
  .max(max, `${label} tối đa ${max} ký tự.`)
  .refine((value) => !/[\u0000-\u001f\u007f]/u.test(value), `${label} chứa ký tự không hợp lệ.`);

const amount = z.union([z.number(), z.string().regex(/^\d+$/)])
  .transform(Number)
  .pipe(z.number().int().min(0).max(maxAmount));
const loanShape = {
  full_name: text("Họ và tên", 100, 1),
  phone: z.string().transform((value, ctx) => {
    const phone = normalizePhone(value);
    if (phone) return phone;
    ctx.addIssue({ code: "custom", message: "Nhập số di động Việt Nam hợp lệ." });
    return z.NEVER;
  }),
  contract_code: text("Mã hợp đồng", 60, 1),
  status: z.enum(statuses, { error: "Trạng thái khoản vay không hợp lệ." }),
  total_loan: amount,
  pay_amount: amount,
  due_date: text("Ngày đến hạn", 60),
  loan_term: text("Kỳ hạn", 100),
  bank_code: text("Mã ngân hàng", 12, 2).transform((value) => value.toUpperCase())
    .pipe(z.string().regex(/^[A-Z0-9]{2,12}$/, "Mã ngân hàng không hợp lệ.")),
  bank_name: text("Tên ngân hàng", 80, 1),
  account_no: z.string().transform((value) => value.replace(/\s/g, ""))
    .pipe(z.string().regex(/^\d{3,24}$/, "Số tài khoản nhận phải gồm 3 đến 24 chữ số.")),
  account_name: text("Tên chủ tài khoản", 100, 1),
  transfer_note: text("Nội dung chuyển khoản", 150),
  qr_mode: z.enum(["auto", "custom"]),
};

const loanSchema = z.object(loanShape).superRefine((loan, ctx) => {
  if (loan.qr_mode !== "auto") return;
  if (!getBankBin(loan.bank_code)) {
    ctx.addIssue({ code: "custom", message: "Chọn ngân hàng có sẵn hoặc nhập mã BIN 6 chữ số để dùng VietQR." });
  }
  if (loan.account_no.length > maxQrAccount) {
    ctx.addIssue({ code: "custom", message: `Số tài khoản dùng cho VietQR tối đa ${maxQrAccount} chữ số.` });
  }
  if (!validQrNote(loan.transfer_note)) {
    ctx.addIssue({ code: "custom", message: `Nội dung VietQR dùng ký tự không dấu và tối đa ${maxQrNote} ký tự.` });
  }
});

export function parseLoanForm(form: FormData) {
  return loanSchema.safeParse(Object.fromEntries(Object.keys(loanShape).map((key) => [key, form.get(key)])));
}

export function parseLegacyLoan(value: unknown) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const old = value as Record<string, unknown>;
  if (old.id === "default_order_1" && old.fullName === "Nguyễn Văn An" && old.contractCode === "#VN24-8892"
    && old.phone === "0912345678" && old.accountNo === "0988776655") {
    return { sample: true as const };
  }
  return {
    loan: loanSchema.safeParse({
      full_name: old.fullName,
      phone: old.phone,
      contract_code: old.contractCode,
      status: old.status,
      total_loan: old.totalLoan,
      pay_amount: old.payAmount,
      due_date: old.dueDate,
      loan_term: old.loanTerm,
      bank_code: old.bankCode,
      bank_name: old.bankName,
      account_no: old.accountNo,
      account_name: old.accountName,
      transfer_note: old.transferNote,
      qr_mode: old.qrMode,
    }),
    qr: old.customQrDataUrl,
  };
}

export async function normalizeQrImage(bytes: Buffer) {
  if (bytes.length === 0 || bytes.length > maxQrBytes) return null;
  try {
    const image = sharp(bytes, { limitInputPixels: 4_000_000, failOn: "error" });
    const { format, width, height, pages } = await image.metadata();
    if (!format || !["png", "jpeg", "webp"].includes(format) || !width || !height || (pages ?? 1) > 1) return null;
    const png = await image.rotate().resize({ width: 1000, height: 1000, fit: "inside", withoutEnlargement: true })
      .png().toBuffer();
    return png.length <= maxQrBytes ? png.toString("base64") : null;
  } catch {
    return null;
  }
}
