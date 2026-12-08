"use client";

import { Check, Copy, Link2, MessageSquare } from "lucide-react";
import { useState } from "react";

export function CopyButton({ value, label, mode = "text" }: {
  value: string;
  label: string;
  mode?: "text" | "link" | "zalo";
}) {
  const [feedback, setFeedback] = useState("");
  const Icon = feedback === "Đã sao chép" ? Check : mode === "zalo" ? MessageSquare : mode === "link" ? Link2 : Copy;

  async function copy() {
    const url = mode === "text" ? value : new URL(value, window.location.origin).href;
    const text = mode === "zalo"
      ? `VayNhanh24 gửi bạn liên kết tra cứu hồ sơ. Vui lòng xác thực số điện thoại đã đăng ký để xem thông tin thanh toán.\n${url}`
      : url;
    try {
      await navigator.clipboard.writeText(text);
      setFeedback("Đã sao chép");
    } catch {
      setFeedback("Không thể sao chép tự động");
    }
  }

  return (
    <div className="copy-control">
      <button type="button" className="button secondary small" onClick={copy}><Icon size={15} /> {label}</button>
      <span className="copy-feedback" role="status">{feedback}</span>
    </div>
  );
}
