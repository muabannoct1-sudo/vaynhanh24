"use client";

import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { ArrowRight, KeyRound, Mail, ShieldCheck } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { enrollMfa, signInStaff, verifyMfa } from "@/app/auth-actions";
import { FormError } from "./form-error";

type CaptchaProps = { siteKey?: string; nonce?: string };

function useCaptcha({ siteKey, nonce }: CaptchaProps) {
  const widget = useRef<TurnstileInstance>(null);
  const [token, setToken] = useState("");
  const field = siteKey && (
    <div className="captcha">
      <Turnstile
        ref={widget}
        siteKey={siteKey}
        scriptOptions={{ nonce }}
        options={{ size: "flexible", language: "vi", responseField: false }}
        onSuccess={setToken}
        onExpire={() => setToken("")}
        onError={() => setToken("")}
      />
      <input type="hidden" name="captcha" value={token} />
    </div>
  );
  return {
    field,
    ready: !siteKey || Boolean(token),
    reset() {
      setToken("");
      widget.current?.reset();
    },
  };
}

function OtpField() {
  return (
    <label className="field">
      Mã xác thực
      <input name="code" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required />
    </label>
  );
}

export function StaffLoginForm({ enabled, ...options }: CaptchaProps & { enabled: boolean }) {
  const captcha = useCaptcha(options);
  const [email, setEmail] = useState("");
  const [state, action, pending] = useActionState(async (previous: Awaited<ReturnType<typeof signInStaff>>, form: FormData) => {
    const result = await signInStaff(previous, form);
    captcha.reset();
    return result;
  }, {});
  return (
    <form action={action} className="stack">
      <label className="field">Email quản trị
        <span className="input-icon"><Mail size={17} /><input name="email" type="email" autoComplete="username"
          maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} required /></span>
      </label>
      <label className="field">Mật khẩu
        <span className="input-icon"><KeyRound size={17} /><input name="password" type="password"
          autoComplete="current-password" maxLength={256} required /></span>
      </label>
      {captcha.field}
      <FormError error={state.error} />
      {!enabled && <p className="message">Đăng nhập sẽ khả dụng sau khi cấu hình Supabase.</p>}
      <button className="button primary" disabled={pending || !enabled || !captcha.ready}>
        {pending ? "Đang đăng nhập…" : "Đăng nhập"} <ArrowRight size={17} />
      </button>
    </form>
  );
}

export function MfaForm({ factorId }: { factorId?: string }) {
  const [state, setup, pending] = useActionState(enrollMfa, {});
  const activeId = factorId ?? state.setup?.id;
  return (
    <div className="stack">
      {!activeId && (
        <form action={setup} className="stack">
          <p>Thiết lập một ứng dụng xác thực để bảo vệ tài khoản quản trị.</p>
          <button className="button primary" disabled={pending}>
            {pending ? "Đang thiết lập…" : "Thiết lập xác thực hai lớp"} <ShieldCheck size={17} />
          </button>
        </form>
      )}
      {state.setup && (
        <div className="stack">
          <p>Quét mã QR bằng ứng dụng xác thực hoặc nhập khóa thiết lập bên dưới.</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- QR thiết lập nằm trong phản hồi riêng tư của Auth. */}
          <img className="qr-image" src={state.setup.qr} alt="Mã QR thiết lập ứng dụng xác thực" width={180} height={180} />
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
      <OtpField />
      <FormError error={state.error} />
      <button className="button primary" disabled={pending}>{pending ? "Đang xác minh…" : "Xác minh"}</button>
    </form>
  );
}
