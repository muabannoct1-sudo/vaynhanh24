"use client";

import { ShieldCheck } from "lucide-react";
import { useActionState } from "react";
import { enrollMfa, verifyMfa } from "@/actions/auth";
import { FormError } from "@/components/ui/form-error";

export function MfaForm({ factorId }: { factorId?: string }) {
  const [state, setup, pending] = useActionState(enrollMfa, {});
  const activeId = factorId ?? state.setup?.id;

  return (
    <div className="stack">
      {!activeId && (
        <form action={setup} className="stack">
          <p className="section-subtitle">
            Thiết lập một ứng dụng xác thực để bảo vệ tài khoản quản trị.
          </p>
          <button className="button primary full" disabled={pending}>
            <span>{pending ? "Đang thiết lập…" : "Thiết lập xác thực hai lớp"}</span>
            <ShieldCheck size={16} />
          </button>
        </form>
      )}

      {state.setup && (
        <div className="stack">
          <p className="section-subtitle">
            Quét mã QR bằng ứng dụng xác thực hoặc nhập khóa thiết lập bên dưới.
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element -- QR thiết lập nằm trong phản hồi riêng tư của Auth. */}
          <img
            className="qr-image"
            src={state.setup.qr}
            alt="Mã QR thiết lập ứng dụng xác thực"
            width={180}
            height={180}
          />
          <code className="message wrap">{state.setup.secret}</code>
        </div>
      )}

      <FormError error={state.error} />
      {activeId && <MfaCodeForm factorId={activeId} />}
    </div>
  );
}

function MfaCodeForm({ factorId }: { factorId: string }) {
  const [state, action, pending] = useActionState(verifyMfa, {});

  return (
    <form action={action} className="stack">
      <input type="hidden" name="factorId" value={factorId} />
      <label className="field">
        Mã xác thực
        <input
          name="code"
          autoComplete="one-time-code"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          required
        />
      </label>
      <FormError error={state.error} />
      <button className="button primary full" disabled={pending}>
        {pending ? "Đang xác minh…" : "Xác minh"}
      </button>
    </form>
  );
}
