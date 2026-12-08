"use client";

import { Search } from "lucide-react";
import { useActionState } from "react";
import { importLoans, searchLoans } from "@/app/quan-tri/loan-actions";
import type { LoanSummary } from "@/lib/database";
import { pageSize } from "@/lib/loans";
import { FormError } from "./form-error";
import { LoanList } from "./loan-list";

export function AdminList({ loans }: { loans: LoanSummary[] }) {
  const [state, action, pending] = useActionState(searchLoans, { rows: loans, page: 1, search: "" });
  return (
    <div className="stack">
      <form action={action} className="search-form">
        <label className="field">Tìm theo tên, số điện thoại hoặc mã hợp đồng
          <span className="input-icon"><Search size={17} /><input type="search" name="q" maxLength={80}
            defaultValue={state.search} placeholder="Tìm hồ sơ" /></span>
        </label>
        <button className="button primary" disabled={pending}>{pending ? "Đang tìm…" : "Tìm kiếm"}</button>
      </form>
      <FormError error={state.error} />
      <LoanList loans={state.rows.slice(0, pageSize)} staff />
      {(state.page > 1 || state.rows.length > pageSize) && (
        <form action={action} className="pagination" aria-label="Phân trang hồ sơ">
          <input type="hidden" name="q" value={state.search} />
          {state.page > 1 && <button className="button secondary" name="page" value={state.page - 1} disabled={pending}>Trang trước</button>}
          <span>Trang {state.page}</span>
          {state.rows.length > pageSize && <button className="button secondary" name="page" value={state.page + 1} disabled={pending}>Trang sau</button>}
        </form>
      )}
    </div>
  );
}

export function ImportForm() {
  const [state, action, pending] = useActionState(importLoans, {});
  return (
    <form action={action} className="stack">
      <p>Tải lên danh sách JSON xuất từ bản HTML cũ. Hệ thống bỏ qua hồ sơ mẫu và mã hợp đồng đã tồn tại.</p>
      <label className="field">Tệp hồ sơ JSON
        <input type="file" name="legacy_file" accept=".json,application/json" required />
      </label>
      <FormError error={state.error} />
      {state.summary && <p className="message success" role="status">{state.summary}</p>}
      <button className="button primary" disabled={pending}>{pending ? "Đang nhập…" : "Nhập hồ sơ"}</button>
    </form>
  );
}
