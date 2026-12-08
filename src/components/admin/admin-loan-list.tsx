"use client";

import Link from "next/link";
import {
  Banknote,
  Check,
  Clock,
  FileText,
  Landmark,
  Link2,
  MessageSquare,
  Search,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { type LoanFilter, quickDeleteLoan, searchLoans } from "@/actions/loans";
import { FormError } from "@/components/ui/form-error";
import { Panel } from "@/components/ui/panel";
import type { LoanStats } from "@/lib/access";
import type { LoanSummary } from "@/lib/database";
import {
  buildZaloShareText,
  displayPhone,
  formatVnd,
  getLoanStatusTone,
  pageSize,
  payableAmount,
} from "@/lib/loans";
import { ROUTES } from "@/lib/routes";

const FILTERS: { key: LoanFilter; label: string }[] = [
  { key: "all", label: "Tất cả" },
  { key: "due", label: "Cần thu" },
  { key: "urgent", label: "Sắp đến hạn" },
  { key: "settled", label: "Đã tất toán" },
];

export function AdminLoanList({
  initialLoans,
  initialStats,
  savedBankCount,
}: {
  initialLoans: LoanSummary[];
  initialStats: LoanStats;
  savedBankCount: number;
}) {
  const [state, action, pending] = useActionState(searchLoans, {
    rows: initialLoans,
    page: 1,
    search: "",
    filter: "all" as LoanFilter,
  });
  const [stats, setStats] = useState<LoanStats>(initialStats);
  const [deletedIds, setDeletedIds] = useState<Record<string, true>>({});
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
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

  const liveRows = state.rows.filter((loan) => !deletedIds[loan.id]);
  const hasMore = liveRows.length > pageSize;
  const pageRows = liveRows.slice(0, pageSize);

  async function handleCopy(loan: LoanSummary, mode: "link" | "zalo") {
    const url = new URL(ROUTES.customerLoan(loan.id), window.location.origin).href;
    const text = mode === "zalo" ? buildZaloShareText(url) : url;
    const key = `${loan.id}:${mode}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setDeleteError("");
      setNotice(
        mode === "zalo"
          ? `Đã sao chép tin nhắn Zalo + link của ${loan.full_name}.`
          : `Đã sao chép liên kết của ${loan.full_name}.`,
      );
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2000);
    } catch {
      setDeleteError("Không thể sao chép tự động.");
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
      const isUrgent = loan.status === "Sắp đến hạn" || loan.status === "Chờ thanh toán kỳ này";
      setDeletedIds((prev) => ({ ...prev, [loan.id]: true }));
      setStats((prev) => ({
        totalCount: Math.max(0, prev.totalCount - 1),
        totalDueAmount: Math.max(0, prev.totalDueAmount - payableAmount(loan)),
        urgentCount: Math.max(0, prev.urgentCount - (isUrgent ? 1 : 0)),
      }));
      setNotice(`Đã xóa hồ sơ ${loan.full_name} (${loan.contract_code}) và thu hồi liên kết.`);
    });
  }

  return (
    <div className="stack roomy">
      {/* KPI Overview Cards (Database-wide totals) */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon blue"><FileText size={16} /></div>
          <div>
            <p className="kpi-label">Hồ sơ đang có</p>
            <p className="kpi-value">{stats.totalCount}</p>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon emerald"><Banknote size={16} /></div>
          <div>
            <p className="kpi-label">Tổng cần thu</p>
            <p className="kpi-value kpi-money">{formatVnd(stats.totalDueAmount)}</p>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon amber"><Clock size={16} /></div>
          <div>
            <p className="kpi-label">Sắp đến hạn</p>
            <p className="kpi-value">{stats.urgentCount}</p>
          </div>
        </div>

        <Link href={ROUTES.adminBanks} prefetch={false} className="kpi-card kpi-link">
          <div className="kpi-icon indigo"><Landmark size={16} /></div>
          <div>
            <p className="kpi-label">TK Ngân hàng</p>
            <p className="kpi-value">{savedBankCount} đã lưu</p>
          </div>
        </Link>
      </div>

      {/* Main Loan Management Panel */}
      <Panel
        title="Danh sách hồ sơ khách hàng"
        icon={<FileText size={15} />}
        iconTone="blue"
        badge={`${pageRows.length}${hasMore ? "+" : ""} hiển thị`}
      >
        <div className="admin-toolbar">
          <form action={action} className="search-form grow">
            <input type="hidden" name="filter" value={state.filter} />
            <label className="field">
              <span className="input-icon">
                <Search size={14} />
                <input
                  type="search"
                  name="q"
                  maxLength={80}
                  defaultValue={state.search}
                  placeholder="Tìm theo tên, SĐT hoặc mã hợp đồng..."
                  aria-label="Tìm theo tên, số điện thoại hoặc mã hợp đồng"
                />
              </span>
            </label>
            <button className="button primary small" disabled={pending}>
              {pending ? "Đang tìm…" : "Tìm"}
            </button>
          </form>

          <Link className="button success small" href={ROUTES.adminNewLoan} prefetch={false}>
            <UserPlus size={14} />
            <span>Thêm khách mới</span>
          </Link>
        </div>

        <form action={action} className="filter-pills" role="tablist" aria-label="Lọc theo trạng thái">
          <input type="hidden" name="q" value={state.search} />
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="submit"
              name="filter"
              value={item.key}
              role="tab"
              aria-selected={state.filter === item.key}
              disabled={pending}
              className={state.filter === item.key ? "filter-pill active" : "filter-pill"}
            >
              {item.label}
            </button>
          ))}
        </form>

        <FormError error={state.error ?? deleteError} />
        {notice && <p className="message success" role="status">{notice}</p>}

        {pageRows.length === 0 ? (
          <p className="empty">Không có hồ sơ nào phù hợp bộ lọc hiện tại.</p>
        ) : (
          <ul className="loan-list admin-grid-list">
            {pageRows.map((loan, index) => {
              const isConfirming = confirmId === loan.id;
              const isDeleting = deletingId === loan.id;
              const tone = getLoanStatusTone(loan.status);
              const rowNumber = (state.page - 1) * pageSize + index + 1;

              return (
                <li key={loan.id} className="loan-row">
                  <Link className="loan-row-main" href={ROUTES.adminLoan(loan.id)} prefetch={false}>
                    <div className="loan-description">
                      <div className="loan-description-top">
                        <span className="loan-index">#{rowNumber}</span>
                        <strong>{loan.full_name}</strong>
                        <span className={`status-pill ${tone}`}>{loan.status}</span>
                      </div>
                      <p className="loan-meta">
                        <span className="loan-meta-phone">{displayPhone(loan.phone)}</span>
                        {" • "}
                        <span className="loan-amount">{formatVnd(payableAmount(loan))}</span>
                        {" • "}
                        <span>{loan.contract_code}</span>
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
                          className="quick-btn zalo"
                          onClick={() => handleCopy(loan, "zalo")}
                          title={`Sao chép tin nhắn Zalo gửi ${loan.full_name}`}
                        >
                          {copiedKey === `${loan.id}:zalo` ? <Check size={12} /> : <MessageSquare size={12} />}
                          <span>{copiedKey === `${loan.id}:zalo` ? "Đã copy" : "Zalo"}</span>
                        </button>
                        <button
                          type="button"
                          className="quick-btn link"
                          onClick={() => handleCopy(loan, "link")}
                          title={`Sao chép link gửi ${loan.full_name}`}
                        >
                          {copiedKey === `${loan.id}:link` ? <Check size={12} /> : <Link2 size={12} />}
                          <span>{copiedKey === `${loan.id}:link` ? "OK" : "Link"}</span>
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
            <input type="hidden" name="filter" value={state.filter} />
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
      </Panel>
    </div>
  );
}
