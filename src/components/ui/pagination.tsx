import Link from "next/link";

export function Pagination({
  href,
  page,
  hasNext,
}: {
  href: string;
  page: number;
  hasNext: boolean;
}) {
  if (page <= 1 && !hasNext) return null;

  return (
    <nav className="pagination" aria-label="Phân trang hồ sơ">
      {page > 1 && (
        <Link className="button secondary small" href={`${href}?trang=${page - 1}`} prefetch={false}>
          Trang trước
        </Link>
      )}
      <span>Trang {page}</span>
      {hasNext && (
        <Link className="button secondary small" href={`${href}?trang=${page + 1}`} prefetch={false}>
          Trang sau
        </Link>
      )}
    </nav>
  );
}
