import React, { useState } from "react";
import { useStore } from "../../context/StoreContext";

export const AdminLoginView: React.FC = () => {
  const { navigate, loginAdmin, showToast } = useStore();

  const [tab, setTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("admin@kmfashion.vn");
  const [password, setPassword] = useState("MinhAtelier#2025!");
  const [showPassword, setShowPassword] = useState(false);

  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regRole, setRegRole] = useState("admin");
  const [regPassword, setRegPassword] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      showToast("Vui lòng nhập đầy đủ email và mật khẩu quản trị.", "warning");
      return;
    }
    loginAdmin(email.trim());
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regEmail.trim() || !regPassword) {
      showToast("Vui lòng điền đầy đủ thông tin yêu cầu cấp tài khoản.", "warning");
      return;
    }
    showToast(
      `Đã gửi yêu cầu cấp quyền (${regRole}) cho nhân sự ${regName.trim()} tới Ban Quản trị.`,
      "success"
    );
    setTab("login");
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
                    Email hoặc Tên đăng nhập <span className="text-error">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined absolute left-3.5 text-outline text-[18px] pointer-events-none">
                      mail
                    </span>
                    <input
                      type="text"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Nhập email hoặc tên đăng nhập quản trị..."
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

                <div className="flex items-center justify-between pt-1 font-body-sm text-body-sm">
                  <label className="flex items-center gap-2 cursor-pointer select-none text-on-surface-variant hover:text-on-surface">
                    <input
                      type="checkbox"
                      defaultChecked
                      className="w-4 h-4 rounded text-primary-container accent-primary-container cursor-pointer"
                    />
                    <span>Ghi nhớ đăng nhập</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      showToast(
                        "Vui lòng liên hệ Super Admin (admin@kmfashion.vn) để cấp lại mật khẩu nội bộ.",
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
                    Bộ phận &amp; Vai trò đề xuất <span className="text-error">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined absolute left-3.5 text-outline text-[18px] pointer-events-none">
                      manage_accounts
                    </span>
                    <select
                      value={regRole}
                      onChange={(e) => setRegRole(e.target.value)}
                      className="w-full h-11 pl-10 pr-8 bg-surface-container-low rounded-lg text-body-md text-on-surface focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary-container outline-none appearance-none cursor-pointer"
                    >
                      <option value="Quản trị viên hệ thống (Admin)">
                        Quản trị viên hệ thống (Admin)
                      </option>
                      <option value="Quản lý cửa hàng (Store Manager)">
                        Quản lý cửa hàng (Store Manager)
                      </option>
                      <option value="Nhân viên kho vận & Đơn hàng">
                        Nhân viên kho vận &amp; Đơn hàng
                      </option>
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
                  className="w-full h-11 mt-2 bg-primary-container text-on-primary font-title-md text-title-md rounded-lg flex items-center justify-center gap-2 hover:bg-primary transition-all shadow-sm font-medium"
                >
                  <span>Gửi yêu cầu tài khoản</span>
                  <span className="material-symbols-outlined text-[18px]">person_add</span>
                </button>
              </form>
            )}

            <div className="relative my-7 flex items-center justify-center">
              <div className="w-full h-px bg-surface-container-high" />
              <span className="absolute bg-surface-container-lowest px-4 font-caption text-caption uppercase tracking-wider text-outline">
                hoặc xác thực nội bộ
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => loginAdmin("admin@kmfashion.vn")}
                className="h-11 px-4 bg-surface-container-low hover:bg-surface-container-high text-on-surface rounded-lg font-label-md text-label-md flex items-center justify-center gap-2.5 transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    fill="#EA4335"
                  />
                </svg>
                <span>Google Workspace</span>
              </button>
              <button
                type="button"
                onClick={() => loginAdmin("lananh.inventory@kmfashion.vn")}
                className="h-11 px-4 bg-surface-container-low hover:bg-surface-container-high text-on-surface rounded-lg font-label-md text-label-md flex items-center justify-center gap-2.5 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px] text-primary">security</span>
                <span>Doanh nghiệp SSO</span>
              </button>
            </div>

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
