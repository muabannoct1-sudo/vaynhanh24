import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { pageSize } from "@/lib/loans";

type PaginationProps = {
  page: number;
  hasNext: boolean;
  total?: number;
  href?: string;
  pending?: boolean;
};

function pageItems(page: number, last: number) {
  if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, null, last];
  if (page >= last - 3) return [1, null, last - 4, last - 3, last - 2, last - 1, last];
  return [1, null, page - 1, page, page + 1, null, last];
}

export function Pagination({ href, page, hasNext, total, pending }: PaginationProps) {
  if (page <= 1 && !hasNext) return null;
  const last = Math.max(page + Number(hasNext), Math.ceil((total ?? 0) / pageSize));

  function control(target: number, direction?: "prev" | "next") {
    const current = !direction && target === page;
    const label = direction === "prev" ? "Trang trước" : direction === "next" ? "Trang sau" : `Trang ${target}`;
    const props = {
      className: "page-control" + (!direction && Math.abs(page - target) > 1 ? " distant" : ""),
      "aria-label": label,
    };
    const content = direction === "prev" ? <ChevronLeft size={18} aria-hidden /> :
      direction === "next" ? <ChevronRight size={18} aria-hidden /> : target;

    if (current) return <span {...props} aria-current="page">{content}</span>;
    if (target < 1 || target > last) return <span {...props} aria-disabled="true">{content}</span>;
    if (href) {
      return <Link {...props} href={`${href}?trang=${target}`} prefetch={false}>{content}</Link>;
    }
    return <button {...props} type="submit" name="page" value={target} disabled={pending}>{content}</button>;
  }

  return (
    <nav className="pagination" aria-label="Phân trang hồ sơ" aria-busy={pending}>
      <span className="page-summary" role="status">
        Trang <strong>{page}</strong>{total !== undefined && <> / {last} · {total.toLocaleString("vi-VN")} hồ sơ</>}
      </span>
      <div className="page-controls">
        {control(page - 1, "prev")}
        {pageItems(page, last).map((item, index) => item === null ? (
          <span key={`gap-${index}`} className="page-gap" aria-hidden>…</span>
        ) : (
          <span className="page-item" key={item}>{control(item)}</span>
        ))}
        {control(page + 1, "next")}
      </div>
    </nav>
  );
}
