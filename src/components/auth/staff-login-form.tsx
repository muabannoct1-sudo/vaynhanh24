"use client";

import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { ArrowRight, KeyRound, Mail } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { signInStaff } from "@/actions/auth";
import { FormError } from "@/components/ui/form-error";

export function StaffLoginForm({
  enabled,
  siteKey,
  nonce,
}: {
  enabled: boolean;
  siteKey?: string;
  nonce?: string;
}) {
  const widget = useRef<TurnstileInstance>(null);
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");

  const [state, action, pending] = useActionState(
    async (previous: Awaited<ReturnType<typeof signInStaff>>, form: FormData) => {
      const result = await signInStaff(previous, form);
      setToken("");
      widget.current?.reset();
      return result;
    },
    {},
  );

  const captchaReady = !siteKey || Boolean(token);

  return (
    <form action={action} className="stack">
      <label className="field">
        Email quản trị
        <span className="input-icon">
          <Mail size={16} />
          <input
            name="email"
            type="email"
            autoComplete="username"
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </span>
      </label>

      <label className="field">
        Mật khẩu
        <span className="input-icon">
          <KeyRound size={16} />
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            maxLength={256}
            required
          />
        </span>
      </label>

      {siteKey && (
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
      )}

      <FormError error={state.error} />
      {!enabled && <p className="message">Đăng nhập sẽ khả dụng sau khi cấu hình Supabase.</p>}
      <button className="button primary full" disabled={pending || !enabled || !captchaReady}>
        <span>{pending ? "Đang đăng nhập…" : "Đăng nhập"}</span>
        <ArrowRight size={16} />
      </button>
    </form>
  );
}
