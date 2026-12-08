"use client";

import { ShieldCheck, ShieldOff, X } from "lucide-react";
import { useActionState, useState } from "react";
import { disableMfa, enrollMfa, verifyMfa } from "@/actions/auth";
import { FormError } from "@/components/ui/form-error";

export function MfaForm({
  factorId,
  mfaEnabled,
  needsMfa,
}: {
  factorId?: string;
  mfaEnabled: boolean;
  needsMfa: boolean;
}) {
  const [state, setup, pending] = useActionState(enrollMfa, {});
  const activeId = factorId ?? state.setup?.id;

  if (mfaEnabled && !needsMfa) {
    return <DisableMfaSection />;
  }

  return (
    <div className="stack">
      {!activeId && (
        <form action={setup} className="stack">
          <p className="section-subtitle">
            Xác thực 2 lớp đang tắt. Bạn có thể đăng nhập trực tiếp bằng email và mật khẩu, hoặc bật 2FA bằng ứng dụng xác thực (Google Authenticator / Authy) để tăng cường bảo mật.
          </p>
          <button className="button primary full" disabled={pending}>
            <ShieldCheck size={16} />
            <span>{pending ? "Đang thiết lập…" : "Bật xác thực hai lớp (2FA)"}</span>
          </button>
        </form>
      )}

      {state.setup && (
        <div className="stack">
          <p className="section-subtitle">
            Quét mã QR bằng ứng dụng xác thực hoặc nhập khóa thiết lập bên dưới, sau đó nhập mã 6 số để kích hoạt.
          </p>
          <div className="qr-card">
            <div className="qr-frame">
              {/* eslint-disable-next-line @next/next/no-img-element -- QR thiết lập nằm trong phản hồi riêng tư của Auth. */}
              <img
                className="qr-image"
                src={state.setup.qr}
                alt="Mã QR thiết lập ứng dụng xác thực"
                width={180}
                height={180}
              />
            </div>
          </div>
          <code className="message wrap">{state.setup.secret}</code>
        </div>
      )}

      <FormError error={state.error} />
      {activeId && <MfaCodeForm factorId={activeId} isActivating={!mfaEnabled} />}
    </div>
  );
}

function MfaCodeForm({ factorId, isActivating }: { factorId: string; isActivating: boolean }) {
  const [state, action, pending] = useActionState(verifyMfa, {});

  return (
    <form action={action} className="stack">
      <input type="hidden" name="factorId" value={factorId} />
      <label className="field">
        Mã xác thực (6 chữ số)
        <input
          name="code"
          autoComplete="one-time-code"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          placeholder="Nhập 6 chữ số"
          required
        />
      </label>
      <FormError error={state.error} />
      <button className="button primary full" disabled={pending}>
        {pending ? "Đang xác minh…" : isActivating ? "Xác nhận & Bật 2FA" : "Xác minh đăng nhập"}
      </button>
    </form>
  );
}

function DisableMfaSection() {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState(disableMfa, {});

  return (
    <div className="stack">
      <p className="message success" role="status">
        <ShieldCheck size={16} />
        <span>Xác thực hai lớp (2FA) đang được bật cho tài khoản quản trị này.</span>
      </p>
      <p className="section-subtitle">
        Nếu bạn muốn đăng nhập nhanh chỉ bằng email và mật khẩu mà không cần nhập mã 6 số, bạn có thể tắt 2FA bên dưới.
      </p>
      <FormError error={state.error} />
      {!confirming ? (
        <button type="button" className="button danger full" onClick={() => setConfirming(true)}>
          <ShieldOff size={15} />
          <span>Tắt xác thực hai lớp (2FA)</span>
        </button>
      ) : (
        <form action={action} className="actions">
          <button className="button danger grow" disabled={pending}>
            <ShieldOff size={15} />
            <span>{pending ? "Đang tắt…" : "Xác nhận tắt 2FA"}</span>
          </button>
          <button
            type="button"
            className="button neutral"
            disabled={pending}
            onClick={() => setConfirming(false)}
          >
            <X size={15} />
            <span>Hủy</span>
          </button>
        </form>
      )}
    </div>
  );
}
