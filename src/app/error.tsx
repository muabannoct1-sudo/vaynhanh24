"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="page error-page">
      <section className="panel stack">
        <h1>Không thể tải trang</h1>
        <p>Đã xảy ra lỗi khi xử lý yêu cầu. Vui lòng thử lại.</p>
        <button className="button primary" onClick={reset}>Thử lại</button>
      </section>
    </main>
  );
}
