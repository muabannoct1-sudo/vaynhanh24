export const statuses = [
  "Đang hoạt động",
  "Chờ thanh toán kỳ này",
  "Đã giải ngân",
  "Sắp đến hạn",
  "Đã tất toán",
] as const;

export type LoanStatus = (typeof statuses)[number];
export type LoanStatusTone = "active" | "warn" | "neutral";

export const DEFAULT_LOAN_TERM = "Thanh toán 1 kỳ";

export const banks = {
  MB: { name: "MB Bank (Quân Đội)", bin: "970422" },
  VCB: { name: "Vietcombank", bin: "970436" },
  TCB: { name: "Techcombank", bin: "970407" },
  BIDV: { name: "BIDV", bin: "970418" },
  ICB: { name: "VietinBank", bin: "970415" },
  ACB: { name: "ACB (Á Châu)", bin: "970416" },
  VPB: { name: "VPBank", bin: "970432" },
  TPB: { name: "TPBank", bin: "970423" },
  VIB: { name: "VIB", bin: "970441" },
  STB: { name: "Sacombank", bin: "970403" },
  SHB: { name: "SHB", bin: "970443" },
  HDB: { name: "HDBank", bin: "970437" },
  MSB: { name: "MSB", bin: "970426" },
  OCB: { name: "OCB", bin: "970448" },
  VBA: { name: "Agribank", bin: "970405" },
} as const;

export function getBank(code: string) {
  return Object.hasOwn(banks, code) ? banks[code as keyof typeof banks] : undefined;
}

export function getBankBin(code: string) {
  return getBank(code)?.bin ?? (/^\d{6}$/.test(code) ? code : null);
}

export const maxAmount = 999_999_999_999;
export const maxQrBytes = 512 * 1024;
export const pageSize = 20;
export const maxQrNote = 25;
export const maxQrAccount = 19;
export const settledStatus: LoanStatus = statuses[4];

export function paymentDue(loan: { status: string; pay_amount: number }) {
  return loan.status !== settledStatus && loan.pay_amount > 0;
}

export function payableAmount(loan: { status: string; pay_amount: number }) {
  return loan.status === settledStatus ? 0 : loan.pay_amount;
}

export function getLoanStatusTone(status: string): LoanStatusTone {
  if (status === "Sắp đến hạn" || status === "Chờ thanh toán kỳ này" || status === "Cần xác minh") return "warn";
  if (status === settledStatus || status === "Đang tắt 2FA") return "neutral";
  return "active";
}

export function buildZaloShareText(url: string) {
  return `VayNhanh24 gửi bạn liên kết tra cứu hồ sơ. Vui lòng nhập số điện thoại đã đăng ký để xem thông tin thanh toán.\n${url}`;
}

export const loanColumns =
  "id,version,full_name,phone,contract_code,status,total_loan,pay_amount,due_date,loan_term,bank_code,bank_name,account_no,account_name,transfer_note,qr_mode";

export const customerLoanColumns =
  "id,version,full_name,phone,contract_code,status,total_loan,pay_amount,due_date,loan_term,bank_code,bank_name,account_no,transfer_note,qr_mode";

const currency = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
export const formatVnd = (amount: number) => currency.format(amount);

export function normalizePhone(value: unknown) {
  if (typeof value !== "string" || !/^[+\d ().-]{9,24}$/.test(value.trim())) return null;
  const digits = value.replace(/\D/g, "").replace(/^0/, "84");
  return /^84[35789]\d{8}$/.test(digits) ? digits : null;
}

export function displayPhone(phone: string) {
  return phone.replace(/^84/, "0");
}

function removeVietnameseAccents(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

export function customerTransferNote(fullName: string) {
  return removeVietnameseAccents(fullName)
    .replace(/[^a-zA-Z]+/g, " ")
    .trim()
    .slice(0, maxQrNote)
    .trimEnd();
}

export function normalizeSearchText(value: string) {
  return removeVietnameseAccents(value)
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function isLoanId(id: unknown): id is string {
  return typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

export function pageNumber(value: unknown) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 && number <= 100_000 ? number : 1;
}
