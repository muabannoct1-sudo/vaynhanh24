"use client";

import { ArrowRight, Phone } from "lucide-react";
import { useActionState } from "react";
import { lookupLoan } from "@/actions/customer";
import { FormError } from "@/components/ui/form-error";

export function PhoneLookupForm({ enabled, loanId }: { enabled: boolean; loanId?: string }) {
  const [state, action, pending] = useActionState(lookupLoan, {});

  return (
    <form action={action} className="stack">
      {loanId && <input type="hidden" name="loanId" value={loanId} />}
      <label className="field">
        Số điện thoại khách hàng
        <span className="input-icon">
          <Phone size={15} />
          <input
            name="phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder="Ví dụ: 0912345678"
            defaultValue={state.phone ?? ""}
            maxLength={24}
            required
          />
        </span>
      </label>
      <FormError error={state.error} />
      {!enabled && <p className="message">Dịch vụ tra cứu đang tạm thời chưa sẵn sàng.</p>}
      <button className="button primary full" disabled={pending || !enabled}>
        <span>{pending ? "Đang tra cứu…" : "Đăng nhập xem hồ sơ"}</span>
        <ArrowRight size={16} />
      </button>
    </form>
  );
}
