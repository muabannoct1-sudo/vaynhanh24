"use client";

import { Check, Copy, Link2, MessageSquare } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { buildZaloShareText } from "@/lib/loans";

const VARIANT_CLASSES = {
  outline: "button copy-outline",
  solid: "button copy-solid",
  "share-white": "button share-white",
  "share-amber": "button share-amber",
} as const;

export function CopyButton({
  value,
  label,
  mode = "text",
  variant = "outline",
}: {
  value: string;
  label: string;
  mode?: "text" | "link" | "zalo";
  variant?: keyof typeof VARIANT_CLASSES;
}) {
  const [feedback, setFeedback] = useState("");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const Icon =
    feedback === "Đã sao chép"
      ? Check
      : mode === "zalo"
        ? MessageSquare
        : mode === "link"
          ? Link2
          : Copy;

  async function handleCopy() {
    const resolved = mode === "text" ? value : new URL(value, window.location.origin).href;
    const text = mode === "zalo" ? buildZaloShareText(resolved) : resolved;
    try {
      await navigator.clipboard.writeText(text);
      setFeedback("Đã sao chép");
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setFeedback(""), 2200);
    } catch {
      setFeedback("Không thể sao chép tự động");
    }
  }

  return (
    <div className="copy-control">
      <button type="button" className={VARIANT_CLASSES[variant]} onClick={handleCopy}>
        <Icon size={13} />
        <span>{label}</span>
      </button>
      <span className="copy-feedback" role="status">{feedback}</span>
    </div>
  );
}
