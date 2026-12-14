import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { useStore } from "../../context/StoreContext";
import { formatVND } from "../../utils/format";
import { SafeImage } from "../common/SafeImage";
import { api } from "../../api";

type AuthTab = "login" | "register" | "forgot";

export const AccountView: React.FC = () => {
  const {
    customer,
    loginCustomer,
    logoutCustomer,
    updateCustomerMeasurements,
    customerOrders: orders,
    cancelMyOrder,
    wishlist,
    products,
    openQuickView,
    addToCart,
    toggleWishlist,
    navigate,
    showToast,
    registerCustomer,
  } = useStore();

  const [params, setParams] = useSearchParams();
  const tabParam = params.get("tab");
  const tab: AuthTab = tabParam === "register" || tabParam === "forgot" ? tabParam : "login";
  const setTab = (t: AuthTab) => setParams(t === "login" ? {} : { tab: t }, { replace: true });
  const [showPassword, setShowPassword] = useState(false);

  // Login fields
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginErrors, setLoginErrors] = useState<Record<string, string>>({});

  // Register fields
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirm, setRegConfirm] = useState("");
  const [regTerms, setRegTerms] = useState(true);
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});

  // Forgot fields
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotError, setForgotError] = useState("");

  // Measurements state when logged in
  const [measurements, setMeasurements] = useState(
    customer?.measurements || { height: "", weight: "", bust: "", waist: "", hip: "" }
  );
  useEffect(() => {
    if (customer) setMeasurements(customer.measurements);
  }, [customer]);

  const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!loginEmail.trim()) errs.email = "Vui lòng nhập địa chỉ email!";
    if (!loginPassword) errs.password = "Vui lòng nhập mật khẩu tài khoản!";
    if (Object.keys(errs).length > 0) {
      setLoginErrors(errs);
      return;
    }
    setLoginErrors({});
    loginCustomer(loginEmail.trim(), loginPassword);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!regName.trim()) errs.name = "Vui lòng nhập họ và tên của bạn!";
    if (!regEmail.trim() || !isValidEmail(regEmail.trim())) {
      errs.email = "Địa chỉ email không đúng quy chuẩn!";
    }
    if (!regPhone.trim()) errs.phone = "Vui lòng nhập số điện thoại liên lạc!";
    if (!regPassword || regPassword.length < 6) {
      errs.password = "Mật khẩu cần tối thiểu 6 ký tự an toàn!";
    }
    if (regConfirm !== regPassword) {
      errs.confirm = "Mật khẩu xác nhận không khớp!";
    }
    if (!regTerms) {
      errs.terms = "Vui lòng đồng ý với Điều khoản dịch vụ & Chính sách bảo mật.";
    }
    if (Object.keys(errs).length > 0) {
      setRegErrors(errs);
      return;
    }
    setRegErrors({});
    registerCustomer({
      name: regName.trim(),
      email: regEmail.trim(),
      phone: regPhone.trim(),
      password: regPassword,
    });
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim() || !isValidEmail(forgotEmail.trim())) {
      setForgotError("Vui lòng cung cấp địa chỉ email hợp lệ đã đăng ký.");
      return;
    }
    setForgotError("");
    try {
      const { mailConfigured } = await api.forgotPassword(forgotEmail.trim());
      showToast(
        mailConfigured
          ? "Nếu email đã đăng ký, liên kết đặt lại mật khẩu sẽ được gửi tới hộp thư (hiệu lực 30 phút)."
          : "Máy chủ chưa cấu hình gửi email. Vui lòng liên hệ cửa hàng để được hỗ trợ.",
        mailConfigured ? "info" : "warning"
      );
    } catch (err) {
      setForgotError(err instanceof Error ? err.message : "Không gửi được yêu cầu.");
      return;
    }
    setForgotEmail("");
    setTab("login");
  };

  // Logged-in Member Dashboard
  if (customer) {
    const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

    return (
      <section className="max-w-[1440px] mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop py-space-xl space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="font-caption text-caption uppercase tracking-widest text-secondary font-semibold">
              K&amp;M Atelier Membership
            </span>
            <h1 className="font-headline-lg text-headline-lg text-primary font-light">
              Xin chào, {customer.name}
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant">
              {customer.email} • {customer.phone}
            </p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={logoutCustomer}
              className="px-4 py-2.5 rounded-lg bg-error-container/50 hover:bg-error-container text-error font-label-md text-label-md font-medium flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
              Đăng xuất
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Tier Card + Measurements */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-xl bg-primary text-on-primary p-6 shadow-md space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded bg-tertiary-fixed text-on-tertiary-fixed font-caption text-caption uppercase tracking-widest font-bold">
                  {customer.tier}
                </span>
                <span className="font-serif text-lg font-bold tracking-widest text-primary-fixed">
                  KM ATELIER
                </span>
              </div>
              <div>
                <p className="text-caption text-primary-fixed uppercase tracking-wider">
                  Điểm thưởng tích lũy
                </p>
                <p className="text-3xl font-bold tabular-nums">{customer.points.toLocaleString("vi-VN")} điểm</p>
              </div>
              <p className="text-body-sm text-on-primary-container">
                Ưu đãi đặc quyền: Giảm 10% mã <strong>MINH10</strong>.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateCustomerMeasurements(measurements);
              }}
              className="bg-surface-container-lowest rounded-xl p-6 shadow-sm border border-outline-variant/20 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                  Số Đo Cá Nhân
                </h2>
                <span className="material-symbols-outlined text-primary">straighten</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    ["height", "Chiều cao"],
                    ["weight", "Cân nặng"],
                    ["bust", "Vòng ngực"],
                    ["waist", "Vòng eo"],
                    ["hip", "Vòng hông"],
                  ] as const
                ).map(([field, label]) => (
                  <div key={field} className="space-y-1">
                    <label className="text-caption uppercase tracking-wider text-outline font-medium">
                      {label}
                    </label>
                    <input
                      type="text"
                      value={measurements[field]}
                      onChange={(e) =>
                        setMeasurements((prev) => ({ ...prev, [field]: e.target.value }))
                      }
                      className="w-full h-10 px-3 rounded-lg bg-surface-container-low text-body-sm text-on-surface focus:ring-1 focus:ring-primary outline-none"
                    />
                  </div>
                ))}
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold transition-colors"
              >
                Lưu số đo
              </button>
            </form>
          </div>

          {/* Right Column: Orders + Wishlist */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm border border-outline-variant/20 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                  Đơn Hàng Gần Đây ({orders.length})
                </h2>
                <button
                  type="button"
                  onClick={() => navigate("products")}
                  className="text-label-md text-primary hover:underline font-medium"
                >
                  Đặt thêm mẫu mới
                </button>
              </div>
              <div className="divide-y divide-outline-variant/15 max-h-[420px] overflow-y-auto">
                {orders.length === 0 && (
                  <p className="py-3 text-body-sm text-outline">Quý khách chưa có đơn hàng nào.</p>
                )}
                {orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-primary text-body-md">
                          {ord.id}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-primary-fixed/40 text-primary text-caption font-semibold">
                          {ord.status}
                        </span>
                      </div>
                      <p className="text-body-sm text-on-surface-variant mt-0.5">
                        {ord.date} • {ord.paymentLabel} • {ord.items.length} sản phẩm
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-title-md font-bold text-on-surface tabular-nums">
                        {formatVND(ord.total)}
                      </span>
                      {ord.status === "Chờ xác nhận" && (
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Hủy đơn ${ord.id}?`)) cancelMyOrder(ord.id);
                          }}
                          className="px-3 py-1 rounded border border-error text-error text-caption font-semibold hover:bg-error/10"
                        >
                          Hủy đơn
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm border border-outline-variant/20 space-y-4">
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                Thiết Kế Yêu Thích ({wishlistProducts.length})
              </h2>
              {wishlistProducts.length === 0 ? (
                <p className="text-body-sm text-outline">
                  Quý khách chưa lưu thiết kế yêu thích nào.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {wishlistProducts.map((p) => (
                    <div
                      key={p.id}
                      className="flex gap-3 p-3 rounded-lg bg-surface-container-low/60 border border-outline-variant/20"
                    >
                      <button
                        type="button"
                        onClick={() => openQuickView(p)}
                        className="w-16 h-20 rounded overflow-hidden shrink-0"
                      >
                        <SafeImage
                          src={p.image}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                      </button>
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <button
                            type="button"
                            onClick={() => openQuickView(p)}
                            className="font-label-md font-semibold text-on-surface hover:text-primary truncate block w-full text-left"
                          >
                            {p.name}
                          </button>
                          <p className="text-body-sm font-bold text-primary tabular-nums">
                            {formatVND(p.price)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => addToCart(p)}
                            className="px-2.5 py-1 rounded bg-primary text-on-primary text-caption font-semibold hover:bg-primary-container"
                          >
                            Thêm vào giỏ
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleWishlist(p.id)}
                            className="px-2 py-1 rounded text-caption text-outline hover:text-error"
                          >
                            Bỏ thích
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Logged-out Auth Portal matching Stitch HTML
  return (
    <section className="max-w-[1440px] w-full mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop py-10 pb-24">
      <div className="max-w-xl mx-auto w-full">
        <div className="bg-surface-container-lowest shadow-sm rounded-lg p-6 sm:p-10 border border-outline-variant/30 relative overflow-hidden">
          <div className="text-center mb-6">
            <div className="flex flex-col items-center mb-5">
              <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center text-primary-fixed font-headline-md font-semibold tracking-wider shadow-sm mb-3">
                KM
              </div>
              <span className="font-headline-md text-headline-md tracking-wider text-primary font-semibold">
                K&amp;M
              </span>
              <span className="font-caption text-caption tracking-widest text-outline uppercase mt-0.5">
                FASHION &amp; READY-TO-WEAR
              </span>
            </div>
            <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight">
              {tab === "login"
                ? "Đăng nhập"
                : tab === "register"
                ? "Đăng ký thành viên"
                : "Khôi phục mật khẩu"}
            </h1>
          </div>

          {/* Auth Tabs */}
          <div className="mb-6 flex rounded-lg bg-surface-container-low p-1">
            {(
              [
                ["login", "Đăng nhập"],
                ["register", "Đăng ký"],
                ["forgot", "Quên mật khẩu"],
              ] as Array<[AuthTab, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`flex-1 py-2 text-label-md font-label-md font-medium rounded-md transition-all ${
                  tab === key
                    ? "bg-surface-container-lowest text-primary shadow-sm font-semibold"
                    : "text-on-surface-variant hover:text-primary"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* LOGIN TAB */}
          {tab === "login" && (
            <form className="space-y-5" onSubmit={handleLoginSubmit} noValidate>
              <div className="space-y-1.5">
                <label className="block font-label-md text-label-md text-on-surface">
                  Email hoặc Số điện thoại <span className="text-error">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3.5 text-outline text-[18px] pointer-events-none">
                    mail
                  </span>
                  <input
                    type="text"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="Nhập email hoặc tên đăng nhập..."
                    className="w-full h-11 pl-10 pr-3.5 bg-surface-container-low rounded-lg text-body-md text-on-surface placeholder:text-outline/70 focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary-container outline-none transition-all"
                  />
                </div>
                {loginErrors.email && (
                  <p className="font-caption text-caption text-error">{loginErrors.email}</p>
                )}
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
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full h-11 pl-10 pr-10 bg-surface-container-low rounded-lg text-body-md text-on-surface placeholder:text-outline/70 focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary-container outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 text-outline hover:text-on-surface p-1 transition-colors"
                    aria-label="Hiển thị mật khẩu"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {showPassword ? "visibility_off" : "visibility"}
                    </span>
                  </button>
                </div>
                {loginErrors.password && (
                  <p className="font-caption text-caption text-error">{loginErrors.password}</p>
                )}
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
                  onClick={() => setTab("forgot")}
                  className="text-secondary hover:text-primary font-medium underline underline-offset-4 transition-colors"
                >
                  Quên mật khẩu?
                </button>
              </div>

              <button
                type="submit"
                className="w-full h-11 mt-2 bg-primary-container text-on-primary font-title-md text-title-md rounded-lg flex items-center justify-center gap-2 hover:bg-primary transition-all shadow-sm font-medium tracking-wide"
              >
                <span>Đăng nhập</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            </form>
          )}

          {/* REGISTER TAB */}
          {tab === "register" && (
            <form className="space-y-4" onSubmit={handleRegisterSubmit} noValidate>
              <div className="space-y-1">
                <label className="block font-label-md text-label-md text-on-surface">
                  Họ và tên <span className="text-error">*</span>
                </label>
                <input
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Nguyễn Thảo Vy"
                  className="w-full h-11 px-3.5 bg-surface-container-low rounded-lg text-body-md text-on-surface focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                />
                {regErrors.name && (
                  <p className="font-caption text-caption text-error">{regErrors.name}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-label-md text-label-md text-on-surface">
                    Email <span className="text-error">*</span>
                  </label>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="email@domain.com"
                    className="w-full h-11 px-3.5 bg-surface-container-low rounded-lg text-body-md text-on-surface focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                  />
                  {regErrors.email && (
                    <p className="font-caption text-caption text-error">{regErrors.email}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="block font-label-md text-label-md text-on-surface">
                    Số điện thoại <span className="text-error">*</span>
                  </label>
                  <input
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="0908123456"
                    className="w-full h-11 px-3.5 bg-surface-container-low rounded-lg text-body-md text-on-surface focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                  />
                  {regErrors.phone && (
                    <p className="font-caption text-caption text-error">{regErrors.phone}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-label-md text-label-md text-on-surface">
                    Mật khẩu <span className="text-error">*</span>
                  </label>
                  <input
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
                    className="w-full h-11 px-3.5 bg-surface-container-low rounded-lg text-body-md text-on-surface focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                  />
                  {regErrors.password && (
                    <p className="font-caption text-caption text-error">{regErrors.password}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="block font-label-md text-label-md text-on-surface">
                    Xác nhận mật khẩu <span className="text-error">*</span>
                  </label>
                  <input
                    type="password"
                    value={regConfirm}
                    onChange={(e) => setRegConfirm(e.target.value)}
                    placeholder="Nhập lại mật khẩu"
                    className="w-full h-11 px-3.5 bg-surface-container-low rounded-lg text-body-md text-on-surface focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                  />
                  {regErrors.confirm && (
                    <p className="font-caption text-caption text-error">{regErrors.confirm}</p>
                  )}
                </div>
              </div>

              <label className="flex items-start gap-2 text-body-sm text-on-surface-variant cursor-pointer">
                <input
                  type="checkbox"
                  checked={regTerms}
                  onChange={(e) => setRegTerms(e.target.checked)}
                  className="mt-1 accent-primary"
                />
                <span>
                  Tôi đồng ý với Điều khoản dịch vụ &amp; Chính sách bảo mật của K&amp;M Fashion.
                </span>
              </label>
              {regErrors.terms && (
                <p className="font-caption text-caption text-error">{regErrors.terms}</p>
              )}

              <button
                type="submit"
                className="w-full h-11 bg-primary-container text-on-primary font-title-md text-title-md rounded-lg flex items-center justify-center gap-2 hover:bg-primary transition-all shadow-sm font-medium"
              >
                <span>Tạo tài khoản thành viên</span>
                <span className="material-symbols-outlined text-[18px]">person_add</span>
              </button>
            </form>
          )}

          {/* FORGOT TAB */}
          {tab === "forgot" && (
            <form className="space-y-5" onSubmit={handleForgotSubmit} noValidate>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Nhập email đã đăng ký tài khoản K&amp;M Fashion để nhận hướng dẫn đặt lại mật khẩu.
              </p>
              <div className="space-y-1.5">
                <label className="block font-label-md text-label-md text-on-surface">
                  Email đã đăng ký <span className="text-error">*</span>
                </label>
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full h-11 px-3.5 bg-surface-container-low rounded-lg text-body-md text-on-surface focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                />
                {forgotError && <p className="font-caption text-caption text-error">{forgotError}</p>}
              </div>
              <button
                type="submit"
                className="w-full h-11 bg-primary-container text-on-primary font-title-md text-title-md rounded-lg flex items-center justify-center gap-2 hover:bg-primary transition-all shadow-sm font-medium"
              >
                <span>Gửi liên kết khôi phục</span>
                <span className="material-symbols-outlined text-[18px]">send</span>
              </button>
            </form>
          )}

          <div className="relative my-7 flex items-center justify-center">
            <div className="w-full h-px bg-surface-container-high" />
            <span className="absolute bg-surface-container-lowest px-4 font-caption text-caption uppercase tracking-wider text-outline">
              hoặc tiếp tục với
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => loginCustomer("thaovy.google@gmail.com", "Thảo Vy (Google)")}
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
              <span>Đăng nhập với Google</span>
            </button>
            <button
              type="button"
              onClick={() => loginCustomer("thaovy.fb@gmail.com", "Thảo Vy (Facebook)")}
              className="h-11 px-4 bg-surface-container-low hover:bg-surface-container-high text-on-surface rounded-lg font-label-md text-label-md flex items-center justify-center gap-2.5 transition-colors"
            >
              <svg className="w-4 h-4 fill-[#1877F2]" viewBox="0 0 24 24">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
              <span>Đăng nhập với Facebook</span>
            </button>
          </div>

          <div className="mt-8 pt-5 border-t border-outline-variant/30 text-center text-body-sm text-on-surface-variant">
            {tab === "login" ? (
              <p>
                Chưa có tài khoản?{" "}
                <button
                  type="button"
                  onClick={() => setTab("register")}
                  className="text-primary font-medium hover:underline ml-1 inline-flex items-center gap-1"
                >
                  <span>Đăng ký ngay</span>
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </button>
              </p>
            ) : (
              <p>
                Đã có tài khoản K&amp;M?{" "}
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
    </section>
  );
};
