"use client";

import Link from "next/link";
import {
  Banknote,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Landmark,
  Link2,
  MessageSquare,
  RotateCcw,
  Search,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import {
  type LoanFilter,
  type SearchLoansResult,
  quickDeleteLoan,
  quickUpdateLoanStatus,
  searchLoans,
} from "@/actions/loans";
import { FormError } from "@/components/ui/form-error";
import { Pagination } from "@/components/ui/pagination";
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
  statuses,
} from "@/lib/loans";
import { ROUTES } from "@/lib/routes";

const SEARCH_DELAY_MS = 400;
const MIN_SEARCH_LENGTH = 4;

const FILTERS: { key: LoanFilter; label: string }[] = [
  { key: "all", label: "Tất cả" },
  { key: "due", label: "Cần thu" },
  { key: "urgent", label: "Sắp đến hạn" },
  { key: "settled", label: "Đã tất toán" },
];

function isUrgentStatus(status: string) {
  return status === "Sắp đến hạn" || status === "Chờ thanh toán kỳ này";
}

// Keep previous customer records in the browser when submitting a new query.
async function updateSearch(previous: SearchLoansResult, form: FormData): Promise<SearchLoansResult> {
  const result = await searchLoans(form);
  return "rows" in result ? result : { ...previous, error: result.error };
}

export function AdminLoanList({
  initialLoans,
  initialStats,
  savedBankCount,
}: {
  initialLoans: LoanSummary[];
  initialStats: LoanStats;
  savedBankCount: number;
}) {
  const [state, action, pending] = useActionState(updateSearch, {
    rows: initialLoans,
    total: initialStats.totalCount || undefined,
    page: 1,
    search: "",
    filter: "all" as LoanFilter,
  });
  const [, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [edited, setEdited] = useState(false);
  const [composing, setComposing] = useState(false);
  const keyword = query.trim().normalize("NFC");
  const autoSearch = keyword.length >= MIN_SEARCH_LENGTH ? keyword : "";

  useEffect(() => {
    if (!edited || composing || pending || autoSearch === state.search) return;
    const timer = setTimeout(() => {
      setEdited(false);
      const params = new FormData();
      params.set("q", autoSearch);
      params.set("filter", state.filter);
      startTransition(() => action(params));
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [action, autoSearch, composing, edited, pending, state.filter, state.search, startTransition]);

  const [stats, setStats] = useState<LoanStats>(initialStats);
  const [deletedIds, setDeletedIds] = useState<Record<string, true>>({});
  const [statusOverrides, setStatusOverrides] = useState<Record<string, string>>({});
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  function showToast(message: string) {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 2600);
  }

  const liveRows = state.rows
    .filter((loan) => !deletedIds[loan.id])
    .map((loan) => (statusOverrides[loan.id] ? { ...loan, status: statusOverrides[loan.id] } : loan));
  const total = state.total === undefined ? undefined : state.total - (state.rows.length - liveRows.length);
  const hasMore = total === undefined ? liveRows.length > pageSize : state.page * pageSize < total;
  const toolbar = useRef<HTMLDivElement>(null);
  const previousPage = useRef(state.page);
  useEffect(() => {
    if (previousPage.current !== state.page) {
      toolbar.current?.scrollIntoView({ block: "start" });
      previousPage.current = state.page;
    }
  }, [state.page]);

  function refreshList(afterDelete = false) {
    const params = new FormData();
    params.set("q", state.search);
    params.set("filter", state.filter);
    const goBack = afterDelete && liveRows.length === 1 && state.page > 1;
    params.set("page", String(goBack ? state.page - 1 : state.page));
    startTransition(() => action(params));
  }
  const pageRows = liveRows.slice(0, pageSize);

  async function handleCopy(loan: LoanSummary, mode: "link" | "zalo") {
    const url = new URL(ROUTES.customerLoan(loan.id), window.location.origin).href;
    const text = mode === "zalo" ? buildZaloShareText(url) : url;
    const key = `${loan.id}:${mode}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setActionError("");
      showToast(
        mode === "zalo"
          ? `Đã copy tin nhắn Zalo của ${loan.full_name}`
          : `Đã copy link của ${loan.full_name}`,
      );
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2000);
    } catch {
      setActionError("Không thể sao chép tự động.");
    }
  }

  function handleStatusChange(loan: LoanSummary, nextStatus: string) {
    if (nextStatus === loan.status) return;
    setActionError("");
    setBusyId(loan.id);

    const form = new FormData();
    form.set("id", loan.id);
    form.set("status", nextStatus);

    const prevPayable = payableAmount(loan);
    const nextPayable = payableAmount({ status: nextStatus, pay_amount: loan.pay_amount });
    const urgentDelta = Number(isUrgentStatus(nextStatus)) - Number(isUrgentStatus(loan.status));

    startTransition(async () => {
      const result = await quickUpdateLoanStatus(form);
      setBusyId(null);
      if (result.error) {
        setActionError(result.error);
        return;
      }
      setStatusOverrides((prev) => ({ ...prev, [loan.id]: nextStatus }));
      setStats((prev) => ({
        ...prev,
        totalDueAmount: Math.max(0, prev.totalDueAmount - prevPayable + nextPayable),
        urgentCount: Math.max(0, prev.urgentCount + urgentDelta),
      }));
      if (state.filter !== "all") refreshList();
      showToast(`${loan.full_name} → ${nextStatus}`);
    });
  }

  function handleConfirmDelete(loan: LoanSummary) {
    setActionError("");
    setBusyId(loan.id);

    const form = new FormData();
    form.set("id", loan.id);
    form.set("contract_code", loan.contract_code);

    startTransition(async () => {
      const result = await quickDeleteLoan(form);
      setBusyId(null);
      setConfirmId(null);
      if (result.error) {
        setActionError(result.error);
        return;
      }
      setDeletedIds((prev) => ({ ...prev, [loan.id]: true }));
      setStats((prev) => ({
        totalCount: Math.max(0, prev.totalCount - 1),
        totalDueAmount: Math.max(0, prev.totalDueAmount - payableAmount(loan)),
        urgentCount: Math.max(0, prev.urgentCount - (isUrgentStatus(loan.status) ? 1 : 0)),
      }));
      refreshList(true);
      showToast(`Đã xóa hồ sơ ${loan.full_name} & thu hồi link`);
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
            <p className="kpi-value">{savedBankCount}</p>
          </div>
        </Link>
      </div>

      {/* Main Loan Management Panel */}
      <Panel
        title="Danh sách hồ sơ khách hàng"
        icon={<FileText size={15} />}
        iconTone="blue"
        badge={`Trang ${state.page} · ${pageRows.length} hồ sơ`}
      >
        <div className="admin-toolbar" ref={toolbar}>
          <form action={action} className="search-form grow" onSubmit={() => setEdited(false)}>
            <input type="hidden" name="filter" value={state.filter} />
            <label className="field">
              <span className="input-icon">
                <Search size={14} />
                <input
                  type="search"
                  name="q"
                  maxLength={80}
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setEdited(true);
                  }}
                  onCompositionStart={() => setComposing(true)}
                  onCompositionEnd={() => setComposing(false)}
                  placeholder="Tìm theo tên, SĐT hoặc mã hợp đồng..."
                  aria-label="Tìm theo tên, số điện thoại hoặc mã hợp đồng"
                />
              </span>
            </label>
            <button className="button primary small" disabled={pending}>
              {pending ? "Đang tìm…" : "Tìm"}
            </button>
          </form>

          {state.search && (
            <form action={action} onSubmit={() => {
              setEdited(false);
              setQuery("");
            }}>
              <input type="hidden" name="q" value="" />
              <input type="hidden" name="filter" value={state.filter} />
              <button className="button neutral small" disabled={pending} title="Xóa từ khóa tìm kiếm">
                <RotateCcw size={13} />
                <span>Đặt lại</span>
              </button>
            </form>
          )}

          <Link className="button success small" href={ROUTES.adminNewLoan} prefetch={false}>
            <UserPlus size={14} />
            <span>Thêm khách mới</span>
          </Link>
        </div>

        <form
          action={action}
          className="filter-pills"
          role="tablist"
          aria-label="Lọc theo trạng thái"
          onSubmit={() => setEdited(false)}
        >
          <input type="hidden" name="q" value={edited ? autoSearch : state.search} />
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

        <FormError error={state.error ?? actionError} />

        {pageRows.length === 0 ? (
          <p className="empty">Không có hồ sơ nào phù hợp bộ lọc hiện tại.</p>
        ) : (
          <ul className="loan-list admin-grid-list">
            {pageRows.map((loan, index) => {
              const isConfirming = confirmId === loan.id;
              const isBusy = busyId === loan.id;
              const tone = getLoanStatusTone(loan.status);
              const amount = payableAmount(loan);
              const rowNumber = (state.page - 1) * pageSize + index + 1;

              return (
                <li key={loan.id} className="loan-row">
                  <Link className="loan-name-link" href={ROUTES.adminLoan(loan.id)} prefetch={false}>
                    <span className="loan-index">#{rowNumber}</span>
                    <strong>{loan.full_name}</strong>
                  </Link>

                  <Link className="loan-meta-link" href={ROUTES.adminLoan(loan.id)} prefetch={false}>
                    <span className="loan-meta-phone">{displayPhone(loan.phone)}</span>
                    <span>{loan.contract_code}</span>
                  </Link>

                  <select
                    className={`status-select ${tone}`}
                    value={loan.status}
                    disabled={isBusy}
                    aria-label={`Đổi trạng thái hồ sơ ${loan.full_name}`}
                    onChange={(event) => handleStatusChange(loan, event.target.value)}
                    >
                    {statuses.map((statusOption) => (
                      <option key={statusOption} value={statusOption}>
                        {statusOption}
                      </option>
                    ))}
                  </select>

                  <div className="loan-row-bottom">
                    <span className="loan-amount">
                      <span>Cần thu</span> {formatVnd(amount)}
                    </span>
                    <div className="quick-actions">
                      {isConfirming ? (
                        <>
                          <button
                            type="button"
                            className="quick-btn confirm"
                            disabled={isBusy}
                            onClick={() => handleConfirmDelete(loan)}
                            title="Xác nhận xóa hồ sơ và thu hồi liên kết"
                          >
                            <Trash2 size={14} />
                            <span>{isBusy ? "Đang xóa…" : "Xác nhận"}</span>
                          </button>
                          <button
                            type="button"
                            className="quick-btn cancel"
                            disabled={isBusy}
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
                            aria-label={`Sao chép tin nhắn Zalo gửi ${loan.full_name}`}
                            title={`Sao chép tin nhắn Zalo gửi ${loan.full_name}`}
                          >
                            {copiedKey === `${loan.id}:zalo` ? <Check size={14} /> : <MessageSquare size={14} />}
                            <span>{copiedKey === `${loan.id}:zalo` ? "Đã copy" : "Zalo"}</span>
                          </button>
                          <button
                            type="button"
                            className="quick-btn link"
                            onClick={() => handleCopy(loan, "link")}
                            aria-label={`Sao chép link gửi ${loan.full_name}`}
                            title={`Sao chép link gửi ${loan.full_name}`}
                          >
                            {copiedKey === `${loan.id}:link` ? <Check size={14} /> : <Link2 size={14} />}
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
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {(state.page > 1 || hasMore) && (
          <form action={action}>
            <input type="hidden" name="q" value={state.search} />
            <input type="hidden" name="filter" value={state.filter} />
            <Pagination page={state.page} total={total} hasNext={hasMore} pending={pending || !!busyId} />
          </form>
        )}
      </Panel>

      {toast && (
        <div className="toast-pill" role="status" aria-live="polite">
          <CheckCircle2 size={15} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
