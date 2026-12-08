"use client";

import { Trash2, X } from "lucide-react";
import { useActionState, useState } from "react";
import { deleteLoan } from "@/actions/loans";
import { FormError } from "@/components/ui/form-error";
import type { Loan } from "@/lib/database";

export function DeleteLoanButton({
  loan,
}: {
  loan: Pick<Loan, "id" | "version" | "contract_code">;
}) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState(deleteLoan, {});

  if (!confirming) {
    return (
      <div className="stack">
        <FormError error={state.error} />
        <button type="button" className="button danger small" onClick={() => setConfirming(true)}>
          <Trash2 size={13} />
          <span>Xóa hồ sơ</span>
        </button>
      </div>
    );
  }

  return (
    <form className="actions" action={action}>
      <input type="hidden" name="id" value={loan.id} />
      <input type="hidden" name="version" value={loan.version} />
      <button className="quick-btn confirm" disabled={pending}>
        <Trash2 size={12} />
        <span>{pending ? "Đang xóa…" : `Xác nhận xóa ${loan.contract_code}`}</span>
      </button>
      <button
        type="button"
        className="quick-btn cancel"
        disabled={pending}
        onClick={() => setConfirming(false)}
        aria-label="Hủy xóa"
      >
        <X size={13} />
      </button>
      <FormError error={state.error} />
    </form>
  );
}
