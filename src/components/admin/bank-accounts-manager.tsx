"use client";

import { Landmark, Plus, Star, Trash2, X } from "lucide-react";
import { useActionState, useState, useTransition } from "react";
import { createBankAccount, deleteBankAccount, setDefaultBankAccount } from "@/actions/banks";
import { FormError } from "@/components/ui/form-error";
import { Panel } from "@/components/ui/panel";
import type { BankAccount } from "@/lib/database";
import { banks, getBank } from "@/lib/loans";

export function BankAccountsManager({
  initialAccounts,
  unavailable,
}: {
  initialAccounts: BankAccount[];
  unavailable: boolean;
}) {
  const [accounts, setAccounts] = useState<BankAccount[]>(initialAccounts);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  // Add-account form state
  const [bankCode, setBankCode] = useState("MB");
  const [bankName, setBankName] = useState<string>(banks.MB.name);
  const [customBank, setCustomBank] = useState(false);
  const [accountNo, setAccountNo] = useState("");
  const [accountName, setAccountName] = useState("");
  const [label, setLabel] = useState("");
  const [isDefault, setIsDefault] = useState(initialAccounts.length === 0);

  const [createState, createAction, creating] = useActionState(
    async (previous: Awaited<ReturnType<typeof createBankAccount>>, form: FormData) => {
      setActionError("");
      setActionNotice("");
      const result = await createBankAccount(previous, form);
      if (result.account) {
        const saved = result.account;
        setAccounts((prev) => {
          const base = saved.is_default ? prev.map((a) => ({ ...a, is_default: false })) : prev;
          return saved.is_default ? [saved, ...base] : [...base, saved];
        });
        setAccountNo("");
        setAccountName("");
        setLabel("");
        setIsDefault(false);
      }
      return result;
    },
    {},
  );

  function handleSetDefault(account: BankAccount) {
    setActionError("");
    setActionNotice("");
    setBusyId(account.id);
    const form = new FormData();
    form.set("id", account.id);

    startTransition(async () => {
      const result = await setDefaultBankAccount(form);
      setBusyId(null);
      if (result.error) {
        setActionError(result.error);
        return;
      }
      setAccounts((prev) =>
        [...prev]
          .map((item) => ({ ...item, is_default: item.id === account.id }))
          .sort((a, b) => Number(b.is_default) - Number(a.is_default)),
      );
      setActionNotice(`Đã đặt ${account.bank_name} (${account.account_no}) làm mặc định.`);
    });
  }

  function handleDelete(account: BankAccount) {
    setActionError("");
    setActionNotice("");
    setBusyId(account.id);
    const form = new FormData();
    form.set("id", account.id);

    startTransition(async () => {
      const result = await deleteBankAccount(form);
      setBusyId(null);
      setConfirmId(null);
      if (result.error) {
        setActionError(result.error);
        return;
      }
      setAccounts((prev) => prev.filter((item) => item.id !== account.id));
      setActionNotice(`Đã xóa tài khoản ${account.bank_name} (${account.account_no}).`);
    });
  }

  return (
    <div className="loan-details-grid">
      <Panel
        title="Thêm tài khoản nhận tiền"
        icon={<Plus size={15} />}
        iconTone="blue"
      >
        {unavailable && (
          <p className="message error" role="alert">
            Bảng lưu ngân hàng chưa được khởi tạo trên Supabase. Hãy chạy file migration{" "}
            <code>20261208030000_bank_accounts.sql</code> trong SQL Editor.
          </p>
        )}
        <form action={createAction} className="stack">
          <label className="field">
            Ngân hàng nhận tiền
            <select
              value={customBank ? "other" : bankCode}
              onChange={(event) => {
                const code = event.target.value;
                const found = getBank(code);
                setCustomBank(!found);
                setBankCode(found ? code : "");
                setBankName(found?.name ?? "");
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
              <label className="field">
                Mã ngân hàng / BIN
                <input
                  name="bank_code"
                  value={bankCode}
                  maxLength={12}
                  required
                  placeholder="970422"
                  onChange={(e) => setBankCode(e.target.value)}
                />
              </label>
              <label className="field">
                Tên ngân hàng
                <input
                  name="bank_name"
                  value={bankName}
                  maxLength={80}
                  required
                  placeholder="Tên ngân hàng"
                  onChange={(e) => setBankName(e.target.value)}
                />
              </label>
            </div>
          ) : (
            <>
              <input type="hidden" name="bank_code" value={bankCode} />
              <input type="hidden" name="bank_name" value={bankName} />
            </>
          )}

          <div className="form-grid">
            <label className="field">
              Số tài khoản *
              <input
                name="account_no"
                inputMode="numeric"
                value={accountNo}
                maxLength={24}
                required
                placeholder="0988776655"
                onChange={(e) => setAccountNo(e.target.value)}
              />
            </label>
            <label className="field">
              Tên chủ tài khoản *
              <input
                name="account_name"
                value={accountName}
                maxLength={100}
                required
                placeholder="NGUYEN VAN A"
                onChange={(e) => setAccountName(e.target.value)}
              />
            </label>
          </div>

          <label className="field">
            Tên gợi nhớ (tuỳ chọn)
            <input
              name="label"
              value={label}
              maxLength={60}
              placeholder="Ví dụ: Tài khoản chính, TK dự phòng..."
              onChange={(e) => setLabel(e.target.value)}
            />
          </label>

          <label className="checkbox-field">
            <input
              type="checkbox"
              name="is_default"
              value="1"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
            />
            <span>Đặt làm tài khoản mặc định (tự điền sẵn khi tạo hồ sơ mới)</span>
          </label>

          <FormError error={createState.error} />
          {createState.success && <p className="message success" role="status">{createState.success}</p>}

          <button className="button primary full" disabled={creating || unavailable}>
            <Plus size={15} />
            <span>{creating ? "Đang lưu…" : "Lưu tài khoản ngân hàng"}</span>
          </button>
        </form>
      </Panel>

      <Panel
        title="Danh sách ngân hàng đã lưu"
        icon={<Landmark size={15} />}
        iconTone="emerald"
        badge={`${accounts.length} tài khoản`}
        badgeTone="emerald"
      >
        <FormError error={actionError} />
        {actionNotice && <p className="message success" role="status">{actionNotice}</p>}

        {accounts.length === 0 ? (
          <p className="empty">
            Chưa có tài khoản ngân hàng nào được lưu. Thêm tài khoản ở bên cạnh để chọn nhanh trong 1 chạm khi tạo hồ sơ.
          </p>
        ) : (
          <ul className="loan-list">
            {accounts.map((account) => {
              const isBusy = busyId === account.id;
              const isConfirming = confirmId === account.id;

              return (
                <li key={account.id} className={account.is_default ? "bank-account-card default" : "bank-account-card"}>
                  <div className="bank-account-info">
                    <div className="loan-description-top">
                      <strong>{account.bank_name}</strong>
                      {account.is_default && <span className="default-pill">Mặc định</span>}
                      {account.label && <span className="loan-index">{account.label}</span>}
                    </div>
                    <p className="bank-account-no">{account.account_no}</p>
                    <p className="loan-meta">{account.account_name}</p>
                  </div>

                  <div className="quick-actions">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          className="quick-btn confirm"
                          disabled={isBusy}
                          onClick={() => handleDelete(account)}
                        >
                          <Trash2 size={12} />
                          <span>{isBusy ? "Đang xóa…" : "Xác nhận"}</span>
                        </button>
                        <button
                          type="button"
                          className="quick-btn cancel"
                          disabled={isBusy}
                          onClick={() => setConfirmId(null)}
                          aria-label="Hủy xóa"
                        >
                          <X size={13} />
                        </button>
                      </>
                    ) : (
                      <>
                        {!account.is_default && (
                          <button
                            type="button"
                            className="quick-btn link"
                            disabled={isBusy}
                            onClick={() => handleSetDefault(account)}
                            title="Đặt làm tài khoản mặc định"
                          >
                            <Star size={12} />
                            <span>Mặc định</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="quick-btn danger"
                          disabled={isBusy}
                          onClick={() => setConfirmId(account.id)}
                          aria-label={`Xóa tài khoản ${account.account_no}`}
                          title="Xóa tài khoản"
                        >
                          <Trash2 size={13} />
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
