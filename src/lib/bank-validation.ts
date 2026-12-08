import "server-only";
import { z } from "zod";
import { getBankBin, maxQrAccount } from "./loans";

const cleanText = (label: string, max: number, min = 0) =>
  z
    .string()
    .trim()
    .min(min, `Nhập ${label}.`)
    .max(max, `${label} tối đa ${max} ký tự.`)
    .refine((value) => !/[\u0000-\u001f\u007f]/u.test(value), `${label} chứa ký tự không hợp lệ.`);

const bankAccountSchema = z
  .object({
    label: cleanText("Tên gợi nhớ", 60),
    bank_code: cleanText("Mã ngân hàng", 12, 2)
      .transform((value) => value.toUpperCase())
      .pipe(z.string().regex(/^[A-Z0-9]{2,12}$/, "Mã ngân hàng không hợp lệ.")),
    bank_name: cleanText("Tên ngân hàng", 80, 1),
    account_no: z
      .string()
      .transform((value) => value.replace(/\s/g, ""))
      .pipe(z.string().regex(/^\d{3,24}$/, "Số tài khoản phải gồm 3 đến 24 chữ số.")),
    account_name: cleanText("Tên chủ tài khoản", 100, 1).transform((value) => value.toUpperCase()),
    is_default: z.boolean(),
  })
  .superRefine((account, ctx) => {
    if (!getBankBin(account.bank_code)) {
      ctx.addIssue({
        code: "custom",
        message: "Chọn ngân hàng có sẵn hoặc nhập mã BIN gồm 6 chữ số.",
      });
    }
    if (account.account_no.length > maxQrAccount) {
      ctx.addIssue({
        code: "custom",
        message: `Số tài khoản dùng cho VietQR tối đa ${maxQrAccount} chữ số.`,
      });
    }
  });

export function parseBankAccountForm(form: FormData) {
  return bankAccountSchema.safeParse({
    label: String(form.get("label") ?? ""),
    bank_code: String(form.get("bank_code") ?? ""),
    bank_name: String(form.get("bank_name") ?? ""),
    account_no: String(form.get("account_no") ?? ""),
    account_name: String(form.get("account_name") ?? ""),
    is_default: form.get("is_default") === "1",
  });
}
