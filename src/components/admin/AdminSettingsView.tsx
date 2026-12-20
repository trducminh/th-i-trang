import React, { useEffect, useRef, useState } from "react";
import { useStore } from "../../context/StoreContext";
import { SafeImage } from "../common/SafeImage";
import { api } from "../../api";
import type { AdminRequest } from "../../types";

type SettingsTab = "profile" | "password" | "team";

export const AdminSettingsView: React.FC = () => {
  const {
    currentAdmin,
    admins,
    updateCurrentAdminProfile,
    addAdminUser,
    approveAdminRequest,
    toggleAdminActive,
    deleteAdminUser,
    showToast,
    changeAdminPassword,
  } = useStore();

  const isSuperAdmin = currentAdmin?.roleKey === "super_admin";
  const [requests, setRequests] = useState<AdminRequest[]>([]);
  const [busyRequestId, setBusyRequestId] = useState<number | null>(null);

  useEffect(() => {
    if (!isSuperAdmin) return;
    api
      .getAdminRequests()
      .then(setRequests)
      .catch((err) => showToast(err instanceof Error ? err.message : "Không tải được yêu cầu.", "error"));
  }, [isSuperAdmin, showToast]);

  const handleApproveRequest = async (req: AdminRequest) => {
    setBusyRequestId(req.id);
    if (await approveAdminRequest(req.id, req.name)) {
      setRequests((prev) => prev.filter((r) => r.id !== req.id));
    }
    setBusyRequestId(null);
  };

  const handleRejectRequest = async (req: AdminRequest) => {
    const reason = window.prompt(`Lý do từ chối yêu cầu của ${req.name} (có thể bỏ trống):`);
    if (reason === null) return;
    setBusyRequestId(req.id);
    try {
      const { emailSent } = await api.rejectAdminRequest(req.id, reason.trim() || undefined);
      setRequests((prev) => prev.filter((r) => r.id !== req.id));
      showToast(
        emailSent ? `Đã từ chối yêu cầu của ${req.name} và gửi email thông báo.` : `Đã từ chối yêu cầu của ${req.name}. Chưa gửi được email.`,
        emailSent ? "info" : "warning"
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Không từ chối được yêu cầu.", "error");
    } finally {
      setBusyRequestId(null);
    }
  };

  const [tab, setTab] = useState<SettingsTab>("profile");
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Tab 1 Profile form state
  const [name, setName] = useState(currentAdmin?.name || "");
  const [email, setEmail] = useState(currentAdmin?.email || "");
  const [phone, setPhone] = useState(currentAdmin?.phone || "");
  const [avatarUrl, setAvatarUrl] = useState(currentAdmin?.avatar || "");

  // Tab 2 Password form state
  const [currPass, setCurrPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confPass, setConfPass] = useState("");
  const [showCurr, setShowCurr] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConf, setShowConf] = useState(false);

  // Tab 3 Add Team Admin modal & Delete modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPhone, setNewAdminPhone] = useState("");
  const [newAdminRole, setNewAdminRole] = useState("Stylist & Tư vấn VIP");
  const [newAdminBranch, setNewAdminBranch] = useState("Hà Nội Flagship Atelier");
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Password strength calculation
  const hasLen8 = newPass.length >= 8;
  const hasUpperLower = /[A-Z]/.test(newPass) && /[a-z]/.test(newPass);
  const hasNumSpecial = /[0-9]/.test(newPass) && /[!@#$%^&*]/.test(newPass);
  const strengthScore = [hasLen8, hasUpperLower, hasNumSpecial, newPass.length >= 12].filter(
    Boolean
  ).length;

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== "string") return;
      try {
        const { url } = await api.uploadImage(reader.result);
        setAvatarUrl(url);
        updateCurrentAdminProfile({ avatar: url });
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Không tải ảnh lên được.", "error");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateCurrentAdminProfile({
      name: name.trim() || currentAdmin?.name || "",
      email: email.trim() || currentAdmin?.email || "",
      phone: phone.trim(),
      avatar: avatarUrl,
    });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currPass) {
      showToast("Vui lòng nhập mật khẩu hiện tại.", "warning");
      return;
    }
    if (newPass !== confPass) {
      showToast("Mật khẩu xác nhận không khớp với mật khẩu mới.", "error");
      return;
    }
    if (strengthScore < 3) {
      showToast("Mật khẩu mới chưa đạt tiêu chuẩn bảo mật Super Admin.", "warning");
      return;
    }
    if (await changeAdminPassword(currPass, newPass)) {
      setCurrPass("");
      setNewPass("");
      setConfPass("");
    }
  };

  const [inviteUrl, setInviteUrl] = useState<string | null>(null);

  const handleAddAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminName.trim() || !newAdminEmail.trim() || !newAdminPhone.trim()) {
      showToast("Vui lòng nhập họ tên, email và số điện thoại của quản trị viên.", "warning");
      return;
    }
    if (!/^(0|\+84)\d{9,10}$/.test(newAdminPhone.replace(/[\s.-]/g, ""))) {
      showToast("Số điện thoại không hợp lệ (VD: 0908123456).", "warning");
      return;
    }
    const result = await addAdminUser({
      name: newAdminName.trim(),
      email: newAdminEmail.trim(),
      phone: newAdminPhone.replace(/[\s.-]/g, ""),
      roleLabel: newAdminRole,
      branch: newAdminBranch,
    });
    if (!result) return;
    setInviteUrl(result.inviteUrl || null);
    setNewAdminName("");
    setNewAdminEmail("");
    setNewAdminPhone("");
    setIsAddModalOpen(false);
  };

  const onlineCount = admins.filter((a) => a.online && a.active).length;

  return (
    <div className="flex flex-col w-full pb-space-xl">
      {inviteUrl && (
        <div className="mb-space-md p-4 rounded-lg bg-surface-container-low border border-secondary space-y-2 text-body-sm">
          <p className="text-on-surface">
            Chưa gửi được email mời. Hãy chuyển liên kết kích hoạt này cho quản trị viên mới (hiệu lực 3 ngày, dùng một lần):
          </p>
          <div className="flex gap-2">
            <input readOnly aria-label="Liên kết kích hoạt" value={inviteUrl} onFocus={(e) => e.target.select()} className="flex-1 h-10 px-3 rounded border border-outline-variant bg-surface-container-lowest font-mono text-caption" />
            <button type="button" onClick={() => setInviteUrl(null)} className="px-4 rounded bg-primary text-on-primary text-label-md">
              Đóng
            </button>
          </div>
        </div>
      )}
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-md mb-space-lg">
        <div className="flex flex-col gap-space-xs">
          <div className="flex items-center gap-space-xs text-on-surface-variant font-caption text-caption tracking-wider uppercase">
            <span>Admin</span>
            <span>/</span>
            <span className="text-primary font-semibold">Tài khoản &amp; Cài đặt hệ thống</span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight font-light">
            Hồ Sơ &amp; Quản Lý Quản Trị Viên
          </h1>
        </div>
      </div>

      {/* Tabs Card */}
      <div className="bg-surface-container-lowest rounded-lg shadow-sm mb-space-lg overflow-hidden border border-outline-variant/15">
        <div className="flex items-center gap-space-xl px-space-lg bg-surface-container-low overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setTab("profile")}
            className={`relative py-space-md flex items-center gap-space-xs font-label-md text-label-md tracking-wide transition-colors whitespace-nowrap ${
              tab === "profile"
                ? "text-primary font-semibold"
                : "text-on-surface-variant hover:text-primary"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">badge</span>
            <span>1. Thông tin cá nhân</span>
            {tab === "profile" && (
              <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setTab("password")}
            className={`relative py-space-md flex items-center gap-space-xs font-label-md text-label-md tracking-wide transition-colors whitespace-nowrap ${
              tab === "password"
                ? "text-primary font-semibold"
                : "text-on-surface-variant hover:text-primary"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">lock_reset</span>
            <span>2. Đổi mật khẩu &amp; An toàn</span>
            {tab === "password" && (
              <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary" />
            )}
          </button>

          {isSuperAdmin && (
          <button
            type="button"
            onClick={() => setTab("team")}
            className={`relative py-space-md flex items-center gap-space-xs font-label-md text-label-md tracking-wide transition-colors whitespace-nowrap ${
              tab === "team"
                ? "text-primary font-semibold"
                : "text-on-surface-variant hover:text-primary"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">admin_panel_settings</span>
            <span>3. Quản lý tài khoản quản trị (Team Admins)</span>
            <span className="bg-primary/10 text-primary px-space-xs py-0.5 rounded text-[11px] font-semibold">
              {admins.length} NV
            </span>
            {tab === "team" && (
              <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary" />
            )}
          </button>
          )}
        </div>

        {/* TAB 1: PROFILE */}
        {tab === "profile" && (
          <div className="p-space-lg md:p-space-xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-xl items-start">
              {/* Avatar Column */}
              <div className="lg:col-span-4 flex flex-col items-center bg-surface-container-low p-space-xl rounded-lg text-center relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-b from-primary/15 to-transparent" />
                <div className="relative z-10 mb-space-md">
                  <div className="w-32 h-32 rounded-full overflow-hidden shadow-md bg-surface-container-lowest p-1">
                    {avatarUrl ? (
                      <SafeImage
                        src={avatarUrl}
                        alt={name}
                        className="w-full h-full object-cover rounded-full"
                      />
                    ) : (
                      <div className="w-full h-full rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center">
                        <span className="material-symbols-outlined text-[56px]">person</span>
                      </div>
                    )}
                  </div>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-md hover:bg-primary-container transition-transform active:scale-95"
                  >
                    <span className="material-symbols-outlined text-[18px]">photo_camera</span>
                  </button>
                </div>

                <div className="z-10 flex flex-col items-center gap-space-xs">
                  <div className="inline-flex items-center gap-space-xs bg-primary text-on-primary px-space-sm py-0.5 rounded font-label-sm text-label-sm tracking-wider uppercase">
                    <span className="material-symbols-outlined text-[14px]">stars</span>
                    <span>{currentAdmin?.roleBadge || currentAdmin?.roleTitle}</span>
                  </div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface mt-space-xs">
                    {name}
                  </h3>
                </div>

                <div className="w-full mt-space-lg bg-surface-container-lowest/70 rounded-lg p-space-md flex flex-col gap-space-sm text-left">
                  <div className="flex items-center justify-between text-body-sm">
                    <span className="text-on-surface-variant">Mã định danh (UUID):</span>
                    <span className="font-mono text-on-surface font-medium">
                      {currentAdmin?.uuid || "-"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-body-sm">
                    <span className="text-on-surface-variant">Chi nhánh chính:</span>
                    <span className="text-on-surface font-medium">
                      {currentAdmin?.branch || "-"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-body-sm">
                    <span className="text-on-surface-variant">Ngày khởi tạo:</span>
                    <span className="text-on-surface font-medium">
                      {currentAdmin?.joinedAt || "-"}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="w-full mt-space-md py-space-sm bg-surface-container-lowest hover:bg-surface-container text-primary font-label-md text-label-md rounded transition-colors flex items-center justify-center gap-space-xs"
                >
                  <span className="material-symbols-outlined text-[18px]">cloud_upload</span>
                  <span>Đổi ảnh đại diện (Upload picture)</span>
                </button>
              </div>

              {/* Form Column */}
              <div className="lg:col-span-8 flex flex-col gap-space-lg">
                <div className="flex flex-col gap-space-xs">
                  <h2 className="font-title-md text-title-md text-on-surface font-semibold uppercase tracking-wider">
                    Thông Tin Định Danh Quản Trị
                  </h2>
                </div>

                <form className="flex flex-col gap-space-md" onSubmit={handleSaveProfile}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                    <div className="flex flex-col gap-space-xs">
                      <label className="font-label-md text-label-md text-on-surface font-medium">
                        Họ và tên <span className="text-error">*</span>
                      </label>
                      <div className="relative flex items-center">
                        <span className="material-symbols-outlined absolute left-3 text-on-surface-variant text-[18px]">
                          person
                        </span>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full h-11 pl-10 pr-space-md bg-surface-container-low rounded text-on-surface font-body-md text-body-md focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-space-xs">
                      <div className="flex items-center justify-between">
                        <label className="font-label-md text-label-md text-on-surface font-medium">
                          Email đăng nhập <span className="text-error">*</span>
                        </label>
                      </div>
                      <div className="relative flex items-center">
                        <span className="material-symbols-outlined absolute left-3 text-on-surface-variant text-[18px]">
                          mail
                        </span>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full h-11 pl-10 pr-space-md bg-surface-container-low rounded text-on-surface font-body-md text-body-md focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-space-xs">
                      <label className="font-label-md text-label-md text-on-surface font-medium">
                        Số điện thoại liên lạc
                      </label>
                      <div className="relative flex items-center">
                        <span className="material-symbols-outlined absolute left-3 text-on-surface-variant text-[18px]">
                          call
                        </span>
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full h-11 pl-10 pr-space-md bg-surface-container-low rounded text-on-surface font-body-md text-body-md focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-space-xs">
                      <label className="font-label-md text-label-md text-on-surface-variant font-medium">
                        Vai trò hệ thống
                      </label>
                      <div className="relative flex items-center">
                        <span className="material-symbols-outlined absolute left-3 text-outline text-[18px]">
                          shield_lock
                        </span>
                        <input
                          type="text"
                          disabled
                          value={
                            currentAdmin?.roleTitle || ""
                          }
                          className="w-full h-11 pl-10 pr-space-md bg-surface-container text-on-surface-variant font-body-md text-body-md rounded cursor-not-allowed opacity-80"
                        />
                      </div>
                    </div>
                  </div>


                  <div className="flex items-center justify-end gap-space-md pt-space-md">
                    <button
                      type="button"
                      onClick={() => {
                        setName(currentAdmin?.name || "");
                        setEmail(currentAdmin?.email || "");
                        setPhone(currentAdmin?.phone || "");
                      }}
                      className="px-space-lg py-space-sm bg-transparent hover:bg-surface-container text-primary font-label-md text-label-md rounded transition-colors"
                    >
                      Khôi phục ban đầu
                    </button>
                    <button
                      type="submit"
                      className="px-space-xl py-space-sm bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md rounded flex items-center gap-space-xs transition-colors shadow-sm"
                    >
                      <span className="material-symbols-outlined text-[18px]">save</span>
                      <span>Lưu thay đổi</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PASSWORD */}
        {tab === "password" && (
          <div className="p-space-lg md:p-space-xl">
            <div className="max-w-2xl mx-auto flex flex-col gap-space-lg">
              <div className="flex flex-col gap-space-xs text-center">
                <div className="w-12 h-12 rounded-full bg-primary/10 text-primary mx-auto flex items-center justify-center mb-space-xs">
                  <span className="material-symbols-outlined text-[24px]">key</span>
                </div>
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-medium">
                  Bảo Vệ Mật Mã &amp; Quản Trị Quyền Hạn
                </h2>
              </div>

              <form
                onSubmit={handleChangePassword}
                className="flex flex-col gap-space-md bg-surface-container-low p-space-xl rounded-lg"
              >
                <div className="flex flex-col gap-space-xs">
                  <label className="font-label-md text-label-md text-on-surface font-medium">
                    Mật khẩu hiện tại <span className="text-error">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type={showCurr ? "text" : "password"}
                      value={currPass}
                      onChange={(e) => setCurrPass(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full h-11 pl-space-md pr-10 bg-surface-container-lowest rounded text-on-surface font-body-md text-body-md focus:ring-1 focus:ring-primary outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurr((p) => !p)}
                      className="absolute right-3 text-on-surface-variant hover:text-on-surface"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {showCurr ? "visibility_off" : "visibility"}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-space-xs">
                  <label className="font-label-md text-label-md text-on-surface font-medium">
                    Mật khẩu mới <span className="text-error">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type={showNew ? "text" : "password"}
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      className="w-full h-11 pl-space-md pr-10 bg-surface-container-lowest rounded text-on-surface font-body-md text-body-md focus:ring-1 focus:ring-primary outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew((p) => !p)}
                      className="absolute right-3 text-on-surface-variant hover:text-on-surface"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {showNew ? "visibility_off" : "visibility"}
                      </span>
                    </button>
                  </div>

                  {/* Strength bar */}
                  <div className="mt-space-xs flex flex-col gap-space-xs">
                    <div className="flex items-center justify-between font-caption text-caption">
                      <span className="text-on-surface-variant">Độ an toàn mật khẩu:</span>
                      <span
                        className={`font-semibold ${
                          strengthScore >= 3 ? "text-primary" : "text-secondary"
                        }`}
                      >
                        {strengthScore === 4
                          ? "Mạnh"
                          : strengthScore >= 2
                          ? "Trung bình"
                          : "Yếu"}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-surface-container-highest rounded-full overflow-hidden flex gap-1">
                      {[1, 2, 3, 4].map((idx) => (
                        <div
                          key={idx}
                          className={`flex-1 rounded-full ${
                            idx <= strengthScore ? "bg-surface-tint" : "bg-transparent"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-space-xs">
                  <label className="font-label-md text-label-md text-on-surface font-medium">
                    Nhập lại mật khẩu mới <span className="text-error">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type={showConf ? "text" : "password"}
                      value={confPass}
                      onChange={(e) => setConfPass(e.target.value)}
                      className="w-full h-11 pl-space-md pr-10 bg-surface-container-lowest rounded text-on-surface font-body-md text-body-md focus:ring-1 focus:ring-primary outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConf((p) => !p)}
                      className="absolute right-3 text-on-surface-variant hover:text-on-surface"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {showConf ? "visibility_off" : "visibility"}
                      </span>
                    </button>
                  </div>
                  {confPass && (
                    <div
                      className={`flex items-center gap-1 font-caption text-caption ${
                        newPass === confPass ? "text-surface-tint" : "text-error"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]">
                        {newPass === confPass ? "check_circle" : "error"}
                      </span>
                      <span>
                        {newPass === confPass
                          ? "Khớp với mật khẩu mới đã nhập"
                          : "Chưa khớp với mật khẩu mới"}
                      </span>
                    </div>
                  )}
                </div>

                <div className="bg-surface-container-lowest p-space-md rounded flex flex-col gap-space-xs font-body-sm text-body-sm text-on-surface-variant">
                  <span className="font-label-sm text-label-sm text-on-surface uppercase font-semibold">
                    Yêu cầu mật khẩu:
                  </span>
                  <ul className="flex flex-col gap-1 list-none pl-0">
                    <li
                      className={`flex items-center gap-space-xs ${
                        hasLen8 ? "text-primary" : "text-outline"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]">check</span>
                      Tối thiểu từ 8 ký tự trở lên (khuyến nghị 12 ký tự)
                    </li>
                    <li
                      className={`flex items-center gap-space-xs ${
                        hasUpperLower ? "text-primary" : "text-outline"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]">check</span>
                      Chứa ít nhất 1 chữ cái in hoa (A-Z) và 1 chữ thường (a-z)
                    </li>
                    <li
                      className={`flex items-center gap-space-xs ${
                        hasNumSpecial ? "text-primary" : "text-outline"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]">check</span>
                      Chứa ít nhất 1 số (0-9) và 1 ký tự đặc biệt (!@#$%^&amp;*)
                    </li>
                  </ul>
                </div>

                <div className="pt-space-sm flex justify-end">
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-space-xl py-space-sm bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md rounded flex items-center justify-center gap-space-xs transition-colors shadow-sm"
                  >
                    <span className="material-symbols-outlined text-[18px]">lock</span>
                    <span>Cập nhật mật khẩu mới</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* TAB 3: TEAM ADMINS */}
        {tab === "team" && isSuperAdmin && (
          <div className="p-space-lg md:p-space-xl flex flex-col gap-space-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-md">
              <div className="flex flex-col">
                <h2 className="font-title-md text-title-md text-on-surface font-semibold">
                  Danh Sách Thành Viên Quản Trị Viên
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(true)}
                className="px-space-lg py-space-sm bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md rounded flex items-center gap-space-xs transition-colors shadow-sm self-start sm:self-auto"
              >
                <span className="material-symbols-outlined text-[18px]">person_add</span>
                <span>Thêm quản trị viên mới</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-md">
              <div className="bg-surface-container-low p-space-md rounded-lg flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="font-caption text-caption text-on-surface-variant uppercase tracking-wider">
                    Tổng nhân sự cấp quyền
                  </span>
                  <span className="font-headline-md text-headline-md text-on-surface font-semibold">
                    {String(admins.length).padStart(2, "0")}
                  </span>
                </div>
                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">group</span>
                </div>
              </div>
              <div className="bg-surface-container-low p-space-md rounded-lg flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="font-caption text-caption text-on-surface-variant uppercase tracking-wider">
                    Đang hoạt động trực tuyến
                  </span>
                  <span className="font-headline-md text-headline-md text-surface-tint font-semibold">
                    {String(onlineCount).padStart(2, "0")}
                  </span>
                </div>
                <div className="w-10 h-10 rounded-full bg-surface-tint/10 text-surface-tint flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">sensors</span>
                </div>
              </div>
              <div className="bg-surface-container-low p-space-md rounded-lg flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="font-caption text-caption text-on-surface-variant uppercase tracking-wider">
                    Chờ xét duyệt bổ sung
                  </span>
                  <span className="font-headline-md text-headline-md text-secondary font-semibold">
                    {String(requests.length).padStart(2, "0")}
                  </span>
                </div>
                <div className="w-10 h-10 rounded-full bg-secondary/10 text-secondary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">pending_actions</span>
                </div>
              </div>
            </div>

            {isSuperAdmin && requests.length > 0 && (
              <div className="rounded-lg shadow-sm bg-surface-container-lowest border border-secondary/30">
                <div className="px-space-lg py-space-md border-b border-outline-variant/20 flex items-center gap-2">
                  <span className="material-symbols-outlined text-secondary text-[20px]">pending_actions</span>
                  <h3 className="font-title-md text-title-md text-on-surface font-semibold">
                    Yêu cầu cấp tài khoản chờ xét duyệt
                  </h3>
                </div>
                <ul className="divide-y divide-surface-container">
                  {requests.map((req) => (
                    <li
                      key={req.id}
                      data-testid="admin-request"
                      className="px-space-lg py-space-md flex flex-col sm:flex-row sm:items-center gap-space-md"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-label-md text-label-md text-on-surface font-semibold">{req.name}</p>
                        <p className="font-caption text-caption text-on-surface-variant truncate">{req.email}{req.phone ? ` • ${req.phone}` : ""}</p>
                      </div>
                      <span className="inline-flex items-center px-space-sm py-0.5 rounded font-label-sm text-label-sm font-semibold bg-secondary-container/40 text-secondary">
                        {req.roleBadge}
                      </span>
                      <span className="font-caption text-caption text-on-surface-variant">{req.createdAt}</span>
                      <div className="flex gap-space-xs">
                        <button
                          type="button"
                          disabled={busyRequestId === req.id}
                          onClick={() => handleApproveRequest(req)}
                          className="h-9 px-4 rounded bg-primary text-on-primary text-label-md font-medium flex items-center gap-1 disabled:opacity-60"
                        >
                          <span className="material-symbols-outlined text-[16px]">check</span>
                          Duyệt
                        </button>
                        <button
                          type="button"
                          disabled={busyRequestId === req.id}
                          onClick={() => handleRejectRequest(req)}
                          className="h-9 px-4 rounded border border-error text-error text-label-md font-medium flex items-center gap-1 hover:bg-error-container/40 disabled:opacity-60"
                        >
                          <span className="material-symbols-outlined text-[16px]">close</span>
                          Từ chối
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="overflow-x-auto rounded-lg shadow-sm bg-surface-container-lowest border border-outline-variant/20">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low">
                    <th className="py-space-md px-space-lg font-label-sm text-label-sm uppercase tracking-wider text-on-surface">
                      Quản trị viên
                    </th>
                    <th className="py-space-md px-space-md font-label-sm text-label-sm uppercase tracking-wider text-on-surface">
                      Vai trò &amp; Chức vụ
                    </th>
                    <th className="py-space-md px-space-md font-label-sm text-label-sm uppercase tracking-wider text-on-surface">
                      Trạng thái
                    </th>
                    <th className="py-space-md px-space-lg font-label-sm text-label-sm uppercase tracking-wider text-on-surface text-right">
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container">
                  {admins.map((adm) => (
                    <tr key={adm.id} className="hover:bg-surface-container-low/60 transition-colors">
                      <td className="py-space-md px-space-lg">
                        <div className="flex items-center gap-space-md">
                          <div className="w-10 h-10 rounded-full overflow-hidden bg-surface-container shrink-0">
                            {adm.avatar ? (
                              <SafeImage
                                src={adm.avatar}
                                alt={adm.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-on-surface-variant">
                                <span className="material-symbols-outlined text-[22px]">person</span>
                              </div>
                            )}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="font-label-md text-label-md text-on-surface font-semibold flex items-center gap-1">
                              {adm.name}
                              {adm.isOwner && (
                                <span
                                  className="material-symbols-outlined text-primary text-[16px]"
                                  title="Đã xác thực"
                                >
                                  verified
                                </span>
                              )}
                            </span>
                            <span className="font-caption text-caption text-on-surface-variant truncate">
                              {adm.email}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-space-md px-space-md">
                        <span
                          className={`inline-flex items-center gap-1 px-space-sm py-0.5 rounded font-label-sm text-label-sm font-semibold ${
                            adm.roleKey === "super_admin"
                              ? "bg-primary/10 text-primary"
                              : adm.roleKey === "stylist"
                              ? "bg-tertiary-container/20 text-tertiary"
                              : "bg-secondary-container/40 text-secondary"
                          }`}
                        >
                          <span className="material-symbols-outlined text-[14px]">
                            {adm.roleKey === "super_admin"
                              ? "shield"
                              : adm.roleKey === "stylist"
                              ? "checkroom"
                              : "local_shipping"}
                          </span>
                          {adm.roleBadge}
                        </span>
                      </td>

                      <td className="py-space-md px-space-md">
                        <div className="flex items-center gap-space-sm">
                          <span
                            className={`inline-flex items-center px-space-xs py-0.5 rounded font-caption text-caption uppercase font-bold ${
                              adm.active
                                ? "bg-surface-tint/15 text-surface-tint"
                                : "bg-error-container text-error"
                            }`}
                          >
                            {adm.active ? "Hoạt động" : "Tạm khóa"}
                          </span>
                          {adm.isOwner ? (
                            <div
                              className="w-8 h-4.5 bg-primary rounded-full relative cursor-not-allowed opacity-90 p-0.5"
                              title="Chủ sở hữu hệ thống"
                            >
                              <div className="w-3.5 h-3.5 bg-surface-container-lowest rounded-full ml-auto" />
                            </div>
                          ) : (
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                checked={adm.active}
                                onChange={() => toggleAdminActive(adm.id)}
                                className="sr-only peer"
                              />
                              <div className="w-8 h-4.5 bg-surface-container-highest rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-primary" />
                            </label>
                          )}
                        </div>
                      </td>

                      <td className="py-space-md px-space-lg text-right">
                        <div className="flex items-center justify-end gap-space-xs">
                          <button
                            type="button"
                            onClick={() =>
                              showToast(
                                adm.isOwner
                                  ? `${adm.name} là chủ sở hữu hệ thống, không thể hạ quyền.`
                                  : `Quyền hiện tại của ${adm.name}: ${adm.roleTitle}`,
                                "info"
                              )
                            }
                            title="Phân quyền"
                            className="p-space-xs text-on-surface-variant hover:text-primary rounded transition-colors"
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              manage_accounts
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={adm.isOwner}
                            onClick={() => setDeleteTargetId(adm.id)}
                            title={adm.isOwner ? "Không thể xoá Owner" : "Xóa tài khoản"}
                            className={`p-space-xs rounded transition-colors ${
                              adm.isOwner
                                ? "text-outline/40 cursor-not-allowed"
                                : "text-on-surface-variant hover:text-error"
                            }`}
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Add Admin Modal */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-[100] bg-on-surface/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsAddModalOpen(false)}
        >
          <form
            onSubmit={handleAddAdminSubmit}
            onClick={(e) => e.stopPropagation()}
            className="bg-surface-container-lowest rounded-xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-outline-variant/30"
          >
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
              <h3 className="font-headline-sm text-headline-sm font-semibold text-primary">
                Tạo Tài Khoản Quản Trị Viên
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-full hover:bg-surface-container text-outline"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="font-label-md text-label-md font-medium text-on-surface">
                  Họ và tên nhân sự <span className="text-error">*</span>
                </label>
                <input
                  type="text"
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  placeholder="Trần Ngọc Mai"
                  required
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low text-body-md text-on-surface focus:ring-1 focus:ring-primary outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="font-label-md text-label-md font-medium text-on-surface">
                  Email nội bộ <span className="text-error">*</span>
                </label>
                <input
                  type="email"
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="mai.stylist@kmfashion.vn"
                  required
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low text-body-md text-on-surface focus:ring-1 focus:ring-primary outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="font-label-md text-label-md font-medium text-on-surface">
                  Số điện thoại <span className="text-error">*</span>
                </label>
                <input
                  type="tel"
                  value={newAdminPhone}
                  onChange={(e) => setNewAdminPhone(e.target.value)}
                  placeholder="0908123456"
                  required
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low text-body-md text-on-surface focus:ring-1 focus:ring-primary outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="font-label-md text-label-md font-medium text-on-surface">
                  Vai trò phân quyền
                </label>
                <select
                  value={newAdminRole}
                  onChange={(e) => setNewAdminRole(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low text-body-md text-on-surface focus:ring-1 focus:ring-primary outline-none"
                >
                  <option value="Stylist & Tư vấn VIP">Stylist &amp; Tư vấn VIP</option>
                  <option value="Đơn hàng & Kho">Đơn hàng &amp; Kho</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-label-md text-label-md font-medium text-on-surface">
                  Chi nhánh Atelier
                </label>
                <select
                  value={newAdminBranch}
                  onChange={(e) => setNewAdminBranch(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low text-body-md text-on-surface focus:ring-1 focus:ring-primary outline-none"
                >
                  <option value="Hà Nội Flagship Atelier">Hà Nội Flagship Atelier</option>
                  <option value="TP. Hồ Chí Minh Atelier (Đồng Khởi)">
                    TP. Hồ Chí Minh Atelier (Đồng Khởi)
                  </option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold"
              >
                Gửi lời mời kích hoạt
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Delete Admin Modal */}
      {deleteTargetId && (
        <div
          className="fixed inset-0 z-[100] bg-on-surface/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDeleteTargetId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-surface-container-lowest rounded-xl shadow-2xl max-w-sm w-full p-6 space-y-4 border border-outline-variant/30"
          >
            <h4 className="font-title-md text-title-md font-semibold text-on-surface">
              Thu hồi quyền &amp; xóa quản trị viên?
            </h4>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Tài khoản sẽ bị ngắt kết nối ngay lập tức khỏi K&amp;M Admin Portal.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTargetId(null)}
                className="px-4 py-2 rounded-lg bg-surface-container text-on-surface font-label-md text-label-md"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteAdminUser(deleteTargetId);
                  setDeleteTargetId(null);
                }}
                className="px-4 py-2 rounded-lg bg-error text-on-error font-label-md text-label-md"
              >
                Xác nhận xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
