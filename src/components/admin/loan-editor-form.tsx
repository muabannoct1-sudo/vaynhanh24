"use client";

import Link from "next/link";
import { Banknote, Check, Landmark, QrCode, Save, UserRound } from "lucide-react";
import { useActionState, useState } from "react";
import { saveLoan } from "@/actions/loans";
import { FormError } from "@/components/ui/form-error";
import { Panel } from "@/components/ui/panel";
import type { BankAccount, Loan, LoanInput } from "@/lib/database";
import {
  banks,
  DEFAULT_LOAN_TERM,
  displayPhone,
  formatVnd,
  getBank,
  maxAmount,
  maxQrBytes,
  maxQrNote,
  statuses,
} from "@/lib/loans";
import { ROUTES } from "@/lib/routes";

const defaultValues: LoanInput = {
  full_name: "",
  phone: "",
  contract_code: "",
  status: statuses[0],
  total_loan: 0,
  pay_amount: 0,
  due_date: "",
  loan_term: DEFAULT_LOAN_TERM,
  bank_code: "MB",
  bank_name: banks.MB.name,
  account_no: "",
  account_name: "",
  transfer_note: "",
  qr_mode: "auto",
};

function generateContractCode() {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `#VN24-${digits}`;
}

function previewVnd(raw: string) {
  if (!raw || !/^\d+$/.test(raw)) return "";
  const num = Number(raw);
  return Number.isSafeInteger(num) ? formatVnd(num) : "";
}

export function LoanEditorForm({
  loan,
  savedBanks = [],
}: {
  loan?: Loan;
  savedBanks?: BankAccount[];
}) {
  const defaultBank = !loan ? (savedBanks.find((b) => b.is_default) ?? savedBanks[0]) : undefined;

  const [values, setValues] = useState(() => ({
    ...defaultValues,
    ...(defaultBank
      ? {
          bank_code: defaultBank.bank_code,
          bank_name: defaultBank.bank_name,
          account_no: defaultBank.account_no,
          account_name: defaultBank.account_name,
        }
      : {}),
    ...loan,
    phone: loan ? displayPhone(loan.phone) : "",
    total_loan: loan ? String(loan.total_loan) : "",
    pay_amount: loan ? String(loan.pay_amount) : "",
  }));
  const [file, setFile] = useState<File>();
  const [customBank, setCustomBank] = useState(
    () => !getBank((loan ?? defaultBank)?.bank_code ?? defaultValues.bank_code),
  );

  function applySavedBank(bank: BankAccount) {
    setCustomBank(!getBank(bank.bank_code));
    setValues((prev) => ({
      ...prev,
      bank_code: bank.bank_code,
      bank_name: bank.bank_name,
      account_no: bank.account_no,
      account_name: bank.account_name,
    }));
  }

  function fillNoteFromPhone() {
    const cleanPhone = values.phone.replace(/\D/g, "").slice(0, 12);
    const nextNote = cleanPhone ? `TT VN24 ${cleanPhone}` : "TT VN24";
    setValues((prev) => ({ ...prev, transfer_note: nextNote.slice(0, maxQrNote) }));
  }

  const [state, action, pending] = useActionState(
    async (previous: Awaited<ReturnType<typeof saveLoan>>, form: FormData) => {
      if (file && file.size > maxQrBytes && values.qr_mode === "custom") {
        return { error: "Ảnh mã QR tối đa 512 KB." };
      }
      if (file) form.set("qr_image", file);
      return saveLoan(previous, form);
    },
    {},
  );

  const cancelUrl = loan ? ROUTES.adminLoan(loan.id) : ROUTES.admin;
  const totalPreview = previewVnd(values.total_loan);
  const payPreview = previewVnd(values.pay_amount);
  const noteTooLong = values.qr_mode === "auto" && values.transfer_note.length > maxQrNote;

  function textField(
    name: keyof LoanInput,
    label: string,
    maxLength: number,
    required = false,
    placeholder?: string,
  ) {
    return (
      <label className="field">
        {label}
        <input
          name={name}
          value={values[name]}
          maxLength={maxLength}
          required={required}
          placeholder={placeholder}
          onChange={(event) => setValues({ ...values, [name]: event.target.value })}
        />
      </label>
    );
  }

  return (
    <form action={action} className="stack roomy">
      {loan && (
        <>
          <input type="hidden" name="id" value={loan.id} />
          <input type="hidden" name="version" value={loan.version} />
        </>
      )}

      <Panel title="Thông tin khách hàng" icon={<UserRound size={15} />} iconTone="blue">
        {textField("full_name", "Họ và tên *", 100, true, "Ví dụ: Nguyễn Văn An")}
        <div className="form-grid">
          <label className="field">
            Số điện thoại *
            <input
              name="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="off"
              required
              maxLength={24}
              placeholder="0912345678"
              value={values.phone}
              onChange={(event) => setValues({ ...values, phone: event.target.value })}
            />
          </label>
          <label className="field">
            <span className="field-head">
              <span>Mã hợp đồng *</span>
              <button
                type="button"
                className="field-action"
                onClick={() => setValues((prev) => ({ ...prev, contract_code: generateContractCode() }))}
              >
                Tạo mã nhanh
              </button>
            </span>
            <input
              name="contract_code"
              value={values.contract_code}
              maxLength={60}
              required
              placeholder="#VN24-8892"
              onChange={(event) => setValues({ ...values, contract_code: event.target.value })}
            />
          </label>
        </div>
        <label className="field">
          Trạng thái khoản vay
          <select
            name="status"
            value={values.status}
            onChange={(event) => setValues({ ...values, status: event.target.value })}
          >
            {statuses.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </label>
      </Panel>

      <Panel title="Thông tin khoản vay" icon={<Banknote size={15} />} iconTone="amber">
        <div className="form-grid">
          <label className="field">
            <span className="field-head">
              <span>Tổng khoản vay (VNĐ) *</span>
              {totalPreview && <span className="amount-preview">{totalPreview}</span>}
            </span>
            <input
              name="total_loan"
              type="number"
              inputMode="numeric"
              min={0}
              max={maxAmount}
              step={1}
              required
              placeholder="10000000"
              value={values.total_loan}
              onChange={(event) => setValues({ ...values, total_loan: event.target.value })}
            />
          </label>

          <label className="field">
            <span className="field-head">
              <span>Số tiền cần thanh toán *</span>
              {payPreview ? (
                <span className="amount-preview">{payPreview}</span>
              ) : values.total_loan ? (
                <button
                  type="button"
                  className="field-action"
                  onClick={() => setValues((prev) => ({ ...prev, pay_amount: prev.total_loan }))}
                >
                  Bằng tổng vay
                </button>
              ) : null}
            </span>
            <input
              name="pay_amount"
              type="number"
              inputMode="numeric"
              min={0}
              max={maxAmount}
              step={1}
              required
              placeholder="2500000"
              value={values.pay_amount}
              onChange={(event) => setValues({ ...values, pay_amount: event.target.value })}
            />
          </label>

          {textField("due_date", "Ngày đến hạn", 60, false, "Ví dụ: 25/12/2026")}
          {textField("loan_term", "Kỳ hạn / Ghi chú", 100, false, "Thanh toán 1 kỳ")}
        </div>
      </Panel>

      <Panel title="Thông tin thanh toán" icon={<QrCode size={15} />} iconTone="emerald">
        <div className="saved-banks-box">
          <div className="saved-banks-header">
            <span className="saved-banks-title">
              <Landmark size={13} />
              <span>Chọn nhanh tài khoản đã lưu</span>
            </span>
            <Link href={ROUTES.adminBanks} className="saved-banks-manage" prefetch={false}>
              Quản lý TK ngân hàng →
            </Link>
          </div>
          {savedBanks.length > 0 ? (
            <div className="saved-banks-chips">
              {savedBanks.map((bank) => {
                const isSelected =
                  values.bank_code === bank.bank_code && values.account_no === bank.account_no;
                return (
                  <button
                    key={bank.id}
                    type="button"
                    className={isSelected ? "bank-chip active" : "bank-chip"}
                    onClick={() => applySavedBank(bank)}
                  >
                    <span className="bank-chip-top">
                      {isSelected && <Check size={12} />}
                      <strong>{bank.label || bank.bank_name}</strong>
                    </span>
                    <span className="bank-chip-sub">
                      {bank.bank_code} • {bank.account_no}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="hint">
              Chưa lưu tài khoản nào. Bấm <strong>Quản lý TK ngân hàng</strong> để lưu sẵn STK của bạn và tự động điền cho các lần sau.
            </p>
          )}
        </div>

        <label className="field">
          Ngân hàng nhận tiền
          <select
            value={customBank ? "other" : values.bank_code}
            onChange={(event) => {
              const code = event.target.value;
              const bank = getBank(code);
              setCustomBank(!bank);
              setValues({ ...values, bank_code: bank ? code : "", bank_name: bank?.name ?? "" });
            }}
          >
            {Object.entries(banks).map(([code, bank]) => (
              <option key={code} value={code}>{bank.name}</option>
            ))}
            <option value="other">Ngân hàng khác</option>
          </select>
        </label>

        {customBank ? (
          <div className="form-grid">
            {textField("bank_code", "Mã ngân hàng / BIN *", 12, true, "970422")}
            {textField("bank_name", "Tên ngân hàng *", 80, true, "Tên ngân hàng")}
          </div>
        ) : (
          <>
            <input type="hidden" name="bank_code" value={values.bank_code} />
            <input type="hidden" name="bank_name" value={values.bank_name} />
          </>
        )}

        <div className="form-grid">
          {textField("account_no", "Số tài khoản nhận *", 32, true, "0988776655")}
          {textField("account_name", "Tên chủ tài khoản *", 100, true, "NGUYEN VAN A")}
        </div>

        <label className="field">
          <span className="field-head">
            <span>Nội dung chuyển khoản</span>
            <span className="actions">
              <button type="button" className="field-action" onClick={fillNoteFromPhone}>
                Điền theo SĐT
              </button>
              {values.qr_mode === "auto" && (
                <span className={noteTooLong ? "note-counter over" : "note-counter"}>
                  {values.transfer_note.length}/{maxQrNote}
                </span>
              )}
            </span>
          </span>
          <input
            name="transfer_note"
            value={values.transfer_note}
            maxLength={values.qr_mode === "auto" ? maxQrNote : 150}
            placeholder="TT VN24 0912345678"
            onChange={(event) => setValues({ ...values, transfer_note: event.target.value })}
          />
        </label>
        {values.qr_mode === "auto" && (
          <p className="hint">
            VietQR hỗ trợ tối đa {maxQrNote} ký tự không dấu. Với ngân hàng khác, nhập mã BIN gồm 6 chữ số.
          </p>
        )}

        <label className="field">
          Nguồn mã QR
          <select
            name="qr_mode"
            value={values.qr_mode}
            onChange={(event) => {
              setValues({ ...values, qr_mode: event.target.value === "custom" ? "custom" : "auto" });
              setFile(undefined);
            }}
          >
            <option value="auto">Tạo tự động bằng VietQR</option>
            <option value="custom">Tải ảnh mã QR lên</option>
          </select>
        </label>

        {values.qr_mode === "custom" && (
          <label className="field">
            Ảnh mã QR
            <input
              type="file"
              name="qr_image"
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) => setFile(event.target.files?.[0])}
            />
            <span className="hint">
              {file?.name ?? (loan?.qr_mode === "custom" ? "Để trống để giữ ảnh hiện tại." : "PNG, JPG hoặc WebP, tối đa 512 KB.")}
            </span>
          </label>
        )}
      </Panel>

      <FormError error={state.error} />
      <div className="actions">
        <Link href={cancelUrl} className="button neutral" prefetch={false}>Hủy</Link>
        <button className="button success grow" disabled={pending}>
          <Save size={16} />
          <span>{pending ? "Đang lưu…" : "Lưu hồ sơ"}</span>
        </button>
      </div>
    </form>
  );
}
