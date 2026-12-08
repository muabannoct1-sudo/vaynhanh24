"use client";

import { Check, Copy, Link2, MessageSquare } from "lucide-react";
import { useState } from "react";

export function CopyButton({
  value,
  label,
  mode = "text",
  variant = "outline",
}: {
  value: string;
  label: string;
  mode?: "text" | "link" | "zalo";
  variant?: "outline" | "solid" | "share-white" | "share-amber";
}) {
  const [feedback, setFeedback] = useState("");
  const Icon = feedback === "Đã sao chép" ? Check : mode === "zalo" ? MessageSquare : mode === "link" ? Link2 : Copy;
  const buttonClass =
    variant === "solid"
      ? "button copy-solid"
      : variant === "share-white"
        ? "button share-white"
        : variant === "share-amber"
          ? "button share-amber"
          : "button copy-outline";

  async function copy() {
    const url = mode === "text" ? value : new URL(value, window.location.origin).href;
    const text = mode === "zalo"
      ? `VayNhanh24 gửi bạn liên kết tra cứu hồ sơ. Vui lòng nhập số điện thoại đã đăng ký để xem thông tin thanh toán.\n${url}`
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
      <button type="button" className={buttonClass} onClick={copy}>
        <Icon size={13} />
        <span>{label}</span>
      </button>
      <span className="copy-feedback" role="status">{feedback}</span>
    </div>
  );
}
