"use client";

import { useActionState } from "react";
import { importLoans } from "@/actions/loans";
import { FormError } from "@/components/ui/form-error";

export function ImportLoansForm() {
  const [state, action, pending] = useActionState(importLoans, {});

  return (
    <form action={action} className="stack">
      <p className="section-subtitle">
        Tải lên danh sách JSON xuất từ bản HTML cũ. Hệ thống bỏ qua hồ sơ mẫu và mã hợp đồng đã tồn tại.
      </p>
      <label className="field">
        Tệp hồ sơ JSON
        <input type="file" name="legacy_file" accept=".json,application/json" required />
      </label>
      <FormError error={state.error} />
      {state.summary && <p className="message success" role="status">{state.summary}</p>}
      <button className="button primary full" disabled={pending}>
        {pending ? "Đang nhập…" : "Nhập hồ sơ"}
      </button>
    </form>
  );
}
