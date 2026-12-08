"use client";

import { KeyRound, Mail, Save } from "lucide-react";
import { useActionState, useState } from "react";
import { updateStaffEmail, updateStaffPassword } from "@/actions/auth";
import { FormError } from "@/components/ui/form-error";
import { Panel } from "@/components/ui/panel";

export function ChangeEmailForm({ currentEmail }: { currentEmail: string }) {
  const [email, setEmail] = useState("");
  const [state, action, pending] = useActionState(
    async (previous: Awaited<ReturnType<typeof updateStaffEmail>>, form: FormData) => {
      const result = await updateStaffEmail(previous, form);
      if (result.success) setEmail("");
      return result;
    },
    {},
  );

  return (
    <Panel title="Đổi Email (Gmail) đăng nhập" icon={<Mail size={15} />} iconTone="blue">
      <div className="bank-row">
        <div>
          <p className="bank-row-label">Email quản trị hiện tại</p>
          <p className="bank-row-value">{currentEmail || "—"}</p>
        </div>
      </div>

      <form action={action} className="stack">
        <label className="field">
          Email (Gmail) mới
          <span className="input-icon">
            <Mail size={15} />
            <input
              name="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              placeholder="tenmoi@gmail.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </span>
        </label>
        <p className="hint">
          Supabase sẽ gửi liên kết xác nhận vào hộp thư để đảm bảo an toàn trước khi áp dụng email mới.
        </p>
        <FormError error={state.error} />
        {state.success && <p className="message success" role="status">{state.success}</p>}
        <button className="button primary full" disabled={pending}>
          <Save size={15} />
          <span>{pending ? "Đang cập nhật…" : "Cập nhật Email"}</span>
        </button>
      </form>
    </Panel>
  );
}

export function ChangePasswordForm() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [state, action, pending] = useActionState(
    async (previous: Awaited<ReturnType<typeof updateStaffPassword>>, form: FormData) => {
      const result = await updateStaffPassword(previous, form);
      if (result.success) {
        setNewPassword("");
        setConfirmPassword("");
      }
      return result;
    },
    {},
  );

  return (
    <Panel title="Đổi mật khẩu quản trị" icon={<KeyRound size={15} />} iconTone="amber">
      <form action={action} className="stack">
        <label className="field">
          Mật khẩu mới (tối thiểu 8 ký tự)
          <span className="input-icon">
            <KeyRound size={15} />
            <input
              name="new_password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={256}
              placeholder="Nhập mật khẩu mới"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
            />
          </span>
        </label>

        <label className="field">
          Nhập lại mật khẩu mới
          <span className="input-icon">
            <KeyRound size={15} />
            <input
              name="confirm_password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={256}
              placeholder="Xác nhận mật khẩu mới"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
            />
          </span>
        </label>

        <FormError error={state.error} />
        {state.success && <p className="message success" role="status">{state.success}</p>}
        <button className="button success full" disabled={pending}>
          <Save size={15} />
          <span>{pending ? "Đang lưu mật khẩu…" : "Đổi mật khẩu"}</span>
        </button>
      </form>
    </Panel>
  );
}
