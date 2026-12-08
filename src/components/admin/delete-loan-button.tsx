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
      <div className="delete-action-wrap">
        <button
          type="button"
          className="button danger small"
          onClick={() => setConfirming(true)}
          title={`Xóa hồ sơ ${loan.contract_code}`}
        >
          <Trash2 size={13} />
          <span>Xóa</span>
        </button>
        <FormError error={state.error} />
      </div>
    );
  }

  return (
    <form className="delete-action-confirm" action={action}>
      <input type="hidden" name="id" value={loan.id} />
      <input type="hidden" name="version" value={loan.version} />
      <button
        className="quick-btn confirm"
        disabled={pending}
        title={`Xác nhận xóa hồ sơ ${loan.contract_code}`}
      >
        <Trash2 size={12} />
        <span>{pending ? "…" : "Xác nhận"}</span>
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
