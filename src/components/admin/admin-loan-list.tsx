"use client";

import Link from "next/link";
import { Check, Link2, Search, Trash2, Upload, UserPlus, X, Zap } from "lucide-react";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { quickDeleteLoan, searchLoans } from "@/actions/loans";
import { FormError } from "@/components/ui/form-error";
import type { LoanSummary } from "@/lib/database";
import { displayPhone, formatVnd, pageSize, payableAmount } from "@/lib/loans";
import { ROUTES } from "@/lib/routes";

export function AdminLoanList({ initialLoans }: { initialLoans: LoanSummary[] }) {
  const [state, action, pending] = useActionState(searchLoans, {
    rows: initialLoans,
    page: 1,
    search: "",
  });
  const [deletedIds, setDeletedIds] = useState<Record<string, true>>({});
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const visibleRows = state.rows.filter((loan) => !deletedIds[loan.id]);
  const hasMore = visibleRows.length > pageSize;
  const pageRows = visibleRows.slice(0, pageSize);
  const countLabel = hasMore ? `${pageRows.length}+ hồ sơ` : `${pageRows.length} hồ sơ`;

  async function handleCopyLink(loan: LoanSummary) {
    const url = new URL(ROUTES.customerLoan(loan.id), window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(loan.id);
      setDeleteError("");
      setNotice(`Đã sao chép liên kết của ${loan.full_name}.`);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopiedId((current) => (current === loan.id ? null : current));
      }, 2000);
    } catch {
      setDeleteError("Không thể sao chép liên kết tự động.");
    }
  }

  function handleConfirmDelete(loan: LoanSummary) {
    setDeleteError("");
    setNotice("");
    setDeletingId(loan.id);

    const form = new FormData();
    form.set("id", loan.id);
    form.set("contract_code", loan.contract_code);

    startTransition(async () => {
      const result = await quickDeleteLoan(form);
      setDeletingId(null);
      setConfirmId(null);
      if (result.error) {
        setDeleteError(result.error);
        return;
      }
      setDeletedIds((prev) => ({ ...prev, [loan.id]: true }));
      setNotice(`Đã xóa hồ sơ ${loan.full_name} (${loan.contract_code}) và thu hồi liên kết.`);
    });
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-header">
        <div className="admin-panel-title">
          <Zap size={14} fill="currentColor" />
          <span>QUẢN LÝ HỒ SƠ VN24</span>
          <span className="admin-count-badge">{countLabel}</span>
        </div>
        <div className="actions">
          <Link className="button primary small" href={ROUTES.adminNewLoan} prefetch={false}>
            <UserPlus size={13} />
            <span>Thêm khách mới</span>
          </Link>
          <Link className="button secondary small" href={ROUTES.adminImport} prefetch={false}>
            <Upload size={13} />
            <span>Nhập cũ</span>
          </Link>
        </div>
      </div>

      <form action={action} className="search-form">
        <label className="field">
          <span className="input-icon">
            <Search size={14} />
            <input
              type="search"
              name="q"
              maxLength={80}
              defaultValue={state.search}
              placeholder="Tìm nhanh theo tên, SĐT hoặc mã hợp đồng..."
              aria-label="Tìm theo tên, số điện thoại hoặc mã hợp đồng"
            />
          </span>
        </label>
        <button className="button primary small" disabled={pending}>
          {pending ? "Đang tìm…" : "Tìm"}
        </button>
      </form>

      <FormError error={state.error ?? deleteError} />
      {notice && <p className="message success" role="status">{notice}</p>}

      {pageRows.length === 0 ? (
        <p className="empty">Không có hồ sơ phù hợp.</p>
      ) : (
        <ul className="loan-list">
          {pageRows.map((loan, index) => {
            const isConfirming = confirmId === loan.id;
            const isDeleting = deletingId === loan.id;
            const isCopied = copiedId === loan.id;

            return (
              <li key={loan.id} className="loan-row">
                <Link className="loan-row-main" href={ROUTES.adminLoan(loan.id)} prefetch={false}>
                  <div className="loan-description">
                    <div className="loan-description-top">
                      <span className="loan-index">#{index + 1}</span>
                      <strong>{loan.full_name}</strong>
                    </div>
                    <p className="loan-meta">
                      <span className="loan-meta-phone">{displayPhone(loan.phone)}</span>
                      {" • "}
                      <span className="loan-amount">{formatVnd(payableAmount(loan))}</span>
                    </p>
                  </div>
                </Link>

                <div className="quick-actions">
                  {isConfirming ? (
                    <>
                      <button
                        type="button"
                        className="quick-btn confirm"
                        disabled={isDeleting}
                        onClick={() => handleConfirmDelete(loan)}
                        title="Xác nhận xóa hồ sơ và thu hồi liên kết"
                      >
                        <Trash2 size={12} />
                        <span>{isDeleting ? "Đang xóa…" : "Xác nhận"}</span>
                      </button>
                      <button
                        type="button"
                        className="quick-btn cancel"
                        disabled={isDeleting}
                        onClick={() => setConfirmId(null)}
                        aria-label="Hủy xóa"
                        title="Hủy"
                      >
                        <X size={13} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="quick-btn link"
                        onClick={() => handleCopyLink(loan)}
                        title={`Sao chép link gửi ${loan.full_name}`}
                      >
                        {isCopied ? <Check size={12} /> : <Link2 size={12} />}
                        <span>{isCopied ? "Đã copy" : "Link"}</span>
                      </button>
                      <button
                        type="button"
                        className="quick-btn danger"
                        onClick={() => setConfirmId(loan.id)}
                        aria-label={`Xóa hồ sơ ${loan.full_name}`}
                        title="Khách đã thanh toán — Xóa & thu hồi link"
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

      {(state.page > 1 || hasMore) && (
        <form action={action} className="pagination" aria-label="Phân trang hồ sơ">
          <input type="hidden" name="q" value={state.search} />
          {state.page > 1 && (
            <button className="button secondary small" name="page" value={state.page - 1} disabled={pending}>
              Trang trước
            </button>
          )}
          <span>Trang {state.page}</span>
          {hasMore && (
            <button className="button secondary small" name="page" value={state.page + 1} disabled={pending}>
              Trang sau
            </button>
          )}
        </form>
      )}
    </section>
  );
}
