import React, { useState } from "react";
import { useSearchParams } from "react-router";
import { useStore } from "../../context/StoreContext";
import { api } from "../../api";

/** Đặt mật khẩu qua liên kết trong email: khách quên mật khẩu hoặc quản trị viên được mời. */
export const ResetPasswordView: React.FC = () => {
  const { navigate, showToast } = useStore();
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState(token ? "" : "Liên kết thiếu mã xác thực.");
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }
    setSaving(true);
    try {
      const { kind } = await api.resetPassword(token, password);
      showToast("Đã đặt mật khẩu mới. Vui lòng đăng nhập.", "success");
      navigate(kind === "admin" ? "admin-login" : "account");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không đặt được mật khẩu.");
      setSaving(false);
    }
  };

  const input =
    "w-full h-11 px-3.5 bg-surface-container-low rounded-lg text-body-md text-on-surface focus:ring-1 focus:ring-primary outline-none";

  return (
    <section className="max-w-md mx-auto py-16 px-6">
      <form onSubmit={submit} className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/30 p-8 space-y-4">
        <h1 className="font-headline-md text-headline-md text-primary">Đặt mật khẩu mới</h1>
        <label className="block space-y-1 text-label-md text-on-surface">
          <span>Mật khẩu mới</span>
          <input type="password" required minLength={6} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
        </label>
        <label className="block space-y-1 text-label-md text-on-surface">
          <span>Nhập lại mật khẩu</span>
          <input type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={input} />
        </label>
        {error && <p role="alert" className="text-body-sm text-error">{error}</p>}
        <button
          type="submit"
          disabled={!token || saving}
          className="w-full h-11 rounded-lg bg-primary text-on-primary text-label-md font-semibold disabled:opacity-50"
        >
          {saving ? "Đang lưu…" : "Lưu mật khẩu"}
        </button>
      </form>
    </section>
  );
};
