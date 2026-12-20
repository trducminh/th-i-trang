import React, { useState } from "react";
import { useStore } from "../../context/StoreContext";
import { api } from "../../api";
import type { AdminRequest } from "../../types";

export const AdminLoginView: React.FC = () => {
  const { navigate, loginAdmin, showToast } = useStore();

  const [tab, setTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regRole, setRegRole] = useState<AdminRequest["roleKey"]>("stylist");
  const [regPassword, setRegPassword] = useState("");
  const [regSending, setRegSending] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      showToast("Vui lòng nhập đầy đủ email và mật khẩu quản trị.", "warning");
      return;
    }
    loginAdmin(email.trim(), password);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regEmail.trim() || !regPhone.trim() || !regPassword) {
      showToast("Vui lòng điền đầy đủ thông tin yêu cầu cấp tài khoản.", "warning");
      return;
    }
    if (!/^(0|\+84)\d{9,10}$/.test(regPhone.replace(/[\s.-]/g, ""))) {
      showToast("Số điện thoại không hợp lệ (VD: 0908123456).", "warning");
      return;
    }
    if (regPassword.length < 8) {
      showToast("Mật khẩu cần tối thiểu 8 ký tự.", "warning");
      return;
    }
    setRegSending(true);
    try {
      await api.requestAdminAccount({
        name: regName.trim(),
        email: regEmail.trim(),
        phone: regPhone.replace(/[\s.-]/g, ""),
        roleKey: regRole,
        password: regPassword,
      });
      showToast(
        `Đã gửi yêu cầu tới Super Admin. Kết quả xét duyệt sẽ được gửi về ${regEmail.trim()}.`,
        "success"
      );
      setRegName("");
      setRegEmail("");
      setRegPhone("");
      setRegPassword("");
      setTab("login");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Không gửi được yêu cầu.", "error");
    } finally {
      setRegSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-between">
      {/* Top Minimal Header */}
      <header className="fixed top-0 left-0 w-full z-50 bg-surface-container-lowest/95 backdrop-blur-md shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        <div className="max-w-[1440px] mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop h-16 flex items-center justify-between border-b border-outline-variant/30">
          <button
            type="button"
            onClick={() => navigate("home")}
            className="flex items-center gap-2.5 text-primary hover:opacity-90 transition-opacity"
          >
            <div className="w-9 h-9 rounded bg-primary text-primary-fixed flex items-center justify-center font-title-md font-bold tracking-tight">
              KM
            </div>
            <div className="flex flex-col leading-tight text-left">
              <span className="font-title-md text-title-md font-bold tracking-widest text-primary">
                K&amp;M
              </span>
              <span className="font-caption text-[10px] tracking-wider text-outline uppercase">
                ADMIN PORTAL
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate("home")}
            className="font-label-md text-label-md text-on-surface-variant hover:text-primary transition-colors flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            <span>Về trang chủ</span>
          </button>
        </div>
      </header>

      <main className="w-full bg-surface flex-1 pt-28 flex flex-col justify-center pb-16 px-margin-mobile">
        <div className="max-w-xl mx-auto w-full">
          <div className="bg-surface-container-lowest shadow-sm rounded-lg p-6 sm:p-10 border border-outline-variant/30">
            <div className="text-center mb-8">
              <div className="flex flex-col items-center mb-6">
                <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center text-primary-fixed font-headline-md font-semibold tracking-wider shadow-sm mb-3">
                  KM
                </div>
                <span className="font-headline-md text-headline-md tracking-wider text-primary font-semibold">
                  K&amp;M
                </span>
                <span className="font-caption text-caption tracking-widest text-outline uppercase mt-0.5">
                  FASHION &amp; ADMIN PORTAL
                </span>
              </div>
              <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight">
                {tab === "login" ? "Đăng nhập Quản trị" : "Tạo tài khoản Quản trị"}
              </h1>
            </div>

            <div className="mb-6 flex rounded-lg bg-surface-container-low p-1">
              <button
                type="button"
                onClick={() => setTab("login")}
                className={`flex-1 py-2 text-label-md font-label-md font-medium rounded-md transition-all duration-200 flex items-center justify-center gap-1.5 ${
                  tab === "login"
                    ? "bg-surface-container-lowest text-primary shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">login</span>
                <span>Đăng nhập</span>
              </button>
              <button
                type="button"
                onClick={() => setTab("register")}
                className={`flex-1 py-2 text-label-md font-label-md font-medium rounded-md transition-all duration-200 flex items-center justify-center gap-1.5 ${
                  tab === "register"
                    ? "bg-surface-container-lowest text-primary shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">person_add</span>
                <span>Yêu cầu cấp tài khoản</span>
              </button>
            </div>

            {tab === "login" ? (
              <form className="space-y-5" onSubmit={handleLogin}>
                <div className="space-y-1.5">
                  <label className="block font-label-md text-label-md text-on-surface">
                    Email <span className="text-error">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined absolute left-3.5 text-outline text-[18px] pointer-events-none">
                      mail
                    </span>
                    <input
                      type="text"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Nhập email quản trị..."
                      required
                      className="w-full h-11 pl-10 pr-3.5 bg-surface-container-low rounded-lg text-body-md text-on-surface placeholder:text-outline/70 focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary-container outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-label-md text-label-md text-on-surface">
                    Mật khẩu <span className="text-error">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined absolute left-3.5 text-outline text-[18px] pointer-events-none">
                      lock
                    </span>
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      required
                      className="w-full h-11 pl-10 pr-10 bg-surface-container-low rounded-lg text-body-md text-on-surface placeholder:text-outline/70 focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary-container outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label="Hiển thị mật khẩu"
                      className="absolute right-3 text-outline hover:text-on-surface p-1 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {showPassword ? "visibility_off" : "visibility"}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-end pt-1 font-body-sm text-body-sm">
                  <button
                    type="button"
                    onClick={() =>
                      showToast(
                        "Vui lòng liên hệ Super Admin để cấp lại mật khẩu nội bộ.",
                        "info"
                      )
                    }
                    className="text-secondary hover:text-primary font-medium underline underline-offset-4 transition-colors"
                  >
                    Quên mật khẩu?
                  </button>
                </div>

                <button
                  type="submit"
                  className="w-full h-11 mt-2 bg-primary-container text-on-primary font-title-md text-title-md rounded-lg flex items-center justify-center gap-2 hover:bg-primary transition-all active:scale-[0.99] shadow-sm font-medium tracking-wide cursor-pointer"
                >
                  <span>Đăng nhập Quản trị</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
              </form>
            ) : (
              <form className="space-y-4" onSubmit={handleRegister}>
                <div className="space-y-1.5">
                  <label className="block font-label-md text-label-md text-on-surface">
                    Họ và tên nhân sự <span className="text-error">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined absolute left-3.5 text-outline text-[18px] pointer-events-none">
                      badge
                    </span>
                    <input
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Nguyễn Văn A"
                      required
                      className="w-full h-11 pl-10 pr-3.5 bg-surface-container-low rounded-lg text-body-md text-on-surface focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary-container outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="block font-label-md text-label-md text-on-surface">
                    Email công vụ / doanh nghiệp <span className="text-error">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined absolute left-3.5 text-outline text-[18px] pointer-events-none">
                      mail
                    </span>
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="nhanvien@kmfashion.vn"
                      required
                      className="w-full h-11 pl-10 pr-3.5 bg-surface-container-low rounded-lg text-body-md text-on-surface focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary-container outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="block font-label-md text-label-md text-on-surface">
                    Số điện thoại <span className="text-error">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined absolute left-3.5 text-outline text-[18px] pointer-events-none">
                      call
                    </span>
                    <input
                      type="tel"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="0908123456"
                      required
                      className="w-full h-11 pl-10 pr-3.5 bg-surface-container-low rounded-lg text-body-md text-on-surface focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary-container outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="block font-label-md text-label-md text-on-surface">
                    Bộ phận &amp; Vai trò đề xuất <span className="text-error">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined absolute left-3.5 text-outline text-[18px] pointer-events-none">
                      manage_accounts
                    </span>
                    <select
                      value={regRole}
                      onChange={(e) => setRegRole(e.target.value as AdminRequest["roleKey"])}
                      className="w-full h-11 pl-10 pr-8 bg-surface-container-low rounded-lg text-body-md text-on-surface focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary-container outline-none appearance-none cursor-pointer"
                    >
                      <option value="stylist">Tư vấn viên phong cách (Stylist)</option>
                      <option value="orders">Nhân viên quản lý đơn hàng &amp; Kho</option>
                    </select>
                    <span className="material-symbols-outlined absolute right-3 text-outline text-[18px] pointer-events-none">
                      expand_more
                    </span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="block font-label-md text-label-md text-on-surface">
                    Mật khẩu đề xuất <span className="text-error">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined absolute left-3.5 text-outline text-[18px] pointer-events-none">
                      lock
                    </span>
                    <input
                      type="password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Tối thiểu 8 ký tự..."
                      required
                      className="w-full h-11 pl-10 pr-3.5 bg-surface-container-low rounded-lg text-body-md text-on-surface focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary-container outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={regSending}
                  className="w-full h-11 mt-2 bg-primary-container text-on-primary font-title-md text-title-md rounded-lg flex items-center justify-center gap-2 hover:bg-primary transition-all shadow-sm font-medium disabled:opacity-60"
                >
                  <span>{regSending ? "Đang gửi..." : "Gửi yêu cầu tài khoản"}</span>
                  <span className="material-symbols-outlined text-[18px]">person_add</span>
                </button>
              </form>
            )}

            <div className="mt-8 pt-5 border-t border-outline-variant/30 text-center text-body-sm text-on-surface-variant">
              {tab === "login" ? (
                <p>
                  Chưa có quyền quản trị?{" "}
                  <button
                    type="button"
                    onClick={() => setTab("register")}
                    className="text-primary font-medium hover:underline ml-1 inline-flex items-center gap-1"
                  >
                    <span>Yêu cầu cấp tài khoản</span>
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </button>
                </p>
              ) : (
                <p>
                  Đã có tài khoản quản trị?{" "}
                  <button
                    type="button"
                    onClick={() => setTab("login")}
                    className="text-primary font-medium hover:underline ml-1 inline-flex items-center gap-1"
                  >
                    <span>Đăng nhập ngay</span>
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </button>
                </p>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
