import React, { useState } from "react";
import { useStore } from "../../context/StoreContext";
import { NavView } from "../../types";
import { canAccess } from "../../utils/adminAccess";

interface AdminLayoutProps {
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const {
    view,
    navigate,
    currentAdmin,
    logoutAdmin,
    orders,
    searchQuery,
    setSearchQuery,
  } = useStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const navItems = ([
    { target: "admin-dashboard", icon: "dashboard", label: "Tổng quan" },
    { target: "admin-orders", icon: "receipt_long", label: "Quản lý đơn hàng" },
    { target: "admin-products", icon: "inventory_2", label: "Quản lý sản phẩm" },
    { target: "admin-add-product", icon: "add_circle", label: "Thêm sản phẩm" },
    { target: "admin-coupons", icon: "sell", label: "Mã giảm giá" },
    { target: "admin-settings", icon: "manage_accounts", label: "Tài khoản admin" },
  ] as Array<{ target: NavView; icon: string; label: string }>).filter((item) =>
    canAccess(currentAdmin, item.target)
  );

  const handleNav = (target: NavView) => {
    navigate(target);
    setMobileMenuOpen(false);
  };

  const pendingOrdersCount = orders.filter((o) => o.status === "Chờ xác nhận").length;

  return (
    <div className="min-h-screen bg-background text-on-surface flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-full w-72 bg-primary text-on-primary z-50 flex-col justify-between shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        <div className="flex flex-col">
          <div className="h-16 px-space-lg flex items-center gap-space-sm bg-primary border-b border-outline-variant/20">
            <div className="w-9 h-9 rounded-lg bg-surface-container-lowest/10 flex items-center justify-center text-on-primary font-bold text-[16px] tracking-wider font-mono">
              KM
            </div>
            <div className="flex flex-col">
              <span className="font-headline-sm text-headline-sm leading-none tracking-wider uppercase text-on-primary font-bold">
                K&amp;M
              </span>
              <span className="font-caption text-caption text-on-primary-container tracking-widest uppercase mt-0.5">
                ADMIN PORTAL
              </span>
            </div>
          </div>

          <div className="px-space-md py-space-sm mt-2">
            <span className="font-caption text-caption uppercase tracking-wider text-on-primary-container px-space-sm">
              Quản trị hệ thống
            </span>
          </div>

          <nav className="flex flex-col gap-space-xs px-space-md">
            {navItems.map((item) => {
              const active = view === item.target;
              return (
                <button
                  key={item.target}
                  type="button"
                  onClick={() => handleNav(item.target)}
                  className={`flex items-center gap-space-sm px-space-md py-space-sm transition-all rounded-lg font-label-md text-label-md text-left ${
                    active
                      ? "bg-primary-container text-on-primary-container font-semibold shadow-xs"
                      : "text-on-primary/80 hover:bg-surface-container-lowest/10 hover:text-on-primary"
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-space-md flex flex-col gap-space-xs border-t border-outline-variant/20">
          <button
            type="button"
            onClick={() => navigate("home")}
            className="flex items-center gap-space-sm px-space-md py-space-sm text-on-primary/80 hover:bg-surface-container-lowest/10 hover:text-on-primary transition-all rounded-lg font-label-md text-label-md text-left"
          >
            <span className="material-symbols-outlined text-[20px]">storefront</span>
            <span>Về trang bán hàng</span>
          </button>
          <button
            type="button"
            onClick={logoutAdmin}
            className="flex items-center gap-space-sm px-space-md py-space-sm text-on-primary/80 hover:bg-surface-container-lowest/10 hover:text-on-primary transition-all rounded-lg font-label-md text-label-md text-left"
          >
            <span className="material-symbols-outlined text-[20px]">logout</span>
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-[90] bg-on-surface/40 backdrop-blur-xs lg:hidden flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-72 bg-primary text-on-primary h-full flex flex-col justify-between shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="h-16 px-5 flex items-center justify-between border-b border-outline-variant/20">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded bg-surface-container-lowest/10 flex items-center justify-center font-bold font-mono">
                    KM
                  </div>
                  <span className="font-bold tracking-wider uppercase">K&amp;M ADMIN</span>
                </div>
                <button type="button" onClick={() => setMobileMenuOpen(false)}>
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              <nav className="p-4 flex flex-col gap-1.5">
                {navItems.map((item) => {
                  const active = view === item.target;
                  return (
                    <button
                      key={item.target}
                      type="button"
                      onClick={() => handleNav(item.target)}
                      className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-label-md text-left ${
                        active
                          ? "bg-primary-container text-on-primary-container font-semibold"
                          : "text-on-primary/80 hover:bg-white/10"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="p-4 border-t border-outline-variant/20 space-y-1">
              <button
                type="button"
                onClick={() => navigate("home")}
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-on-primary/85 hover:bg-white/10 text-left"
              >
                <span className="material-symbols-outlined text-[20px]">storefront</span>
                <span>Về trang bán hàng</span>
              </button>
              <button
                type="button"
                onClick={logoutAdmin}
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-on-primary/85 hover:bg-white/10 text-left"
              >
                <span className="material-symbols-outlined text-[20px]">logout</span>
                <span>Đăng xuất</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 lg:pl-72 flex flex-col min-h-screen w-full min-w-0">
        {/* Top Admin Header */}
        <header className="fixed top-0 left-0 lg:left-72 right-0 h-16 bg-surface-container-lowest/90 backdrop-blur-xl z-40 flex items-center justify-between px-4 md:px-space-lg shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-outline-variant/20">
          <div className="flex items-center gap-space-md">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-surface-container text-on-surface"
              aria-label="Mở menu quản trị"
            >
              <span className="material-symbols-outlined text-[24px]">menu</span>
            </button>

            <div className="flex items-center gap-space-xs text-on-surface-variant font-body-sm text-body-sm">
              <span className="material-symbols-outlined text-[16px]">home</span>
              <span>/</span>
              <span className="font-label-md text-label-md text-on-surface font-medium">
                Atelier Portal
              </span>
            </div>

            <div className="hidden md:flex items-center bg-surface-container-low px-space-md py-1.5 rounded-lg w-72 gap-space-xs">
              <span className="material-symbols-outlined text-on-surface-variant text-[18px]">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm đơn hàng, mẫu thiết kế..."
                className="bg-transparent border-none outline-none font-body-sm text-body-sm text-on-surface placeholder:text-outline w-full"
              />
            </div>
          </div>

          <div className="flex items-center gap-space-md">
            {/* Notifications Popover */}
            {canAccess(currentAdmin, "admin-orders") && (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((p) => !p);
                  setProfileMenuOpen(false);
                }}
                className="relative p-space-xs rounded-full hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors"
                title="Thông báo hệ thống"
              >
                <span className="material-symbols-outlined text-[22px]">notifications</span>
                {pendingOrdersCount > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-error" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 bg-surface-container-lowest rounded-xl shadow-xl border border-outline-variant/30 p-3 z-50 space-y-2">
                  <div className="flex items-center justify-between border-b border-outline-variant/20 pb-2">
                    <span className="font-label-md font-semibold text-on-surface">
                      Thông báo Atelier ({pendingOrdersCount})
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-caption text-outline hover:text-primary"
                    >
                      Đóng
                    </button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
                    {orders.slice(0, 4).map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          navigate("admin-dashboard");
                        }}
                        className="w-full text-left p-2 rounded-lg hover:bg-surface-container-low transition-colors flex items-start gap-2"
                      >
                        <span className="material-symbols-outlined text-primary text-[18px] mt-0.5">
                          shopping_bag
                        </span>
                        <div className="min-w-0">
                          <p className="text-body-sm font-medium text-on-surface truncate">
                            Đơn {o.id} • {o.customerName}
                          </p>
                          <p className="text-caption text-outline">
                            {o.status} • {o.date}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            )}

            {/* Admin Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((p) => !p);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-space-sm pl-space-sm border-l border-outline-variant/30 cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-on-primary overflow-hidden">
                  <span className="material-symbols-outlined text-[18px]">person</span>
                </div>
                <div className="hidden sm:flex flex-col text-left">
                  <span className="font-label-md text-label-md text-on-surface font-medium leading-tight">
                    {currentAdmin?.name || "Minh Hoàng"}
                  </span>
                  <span className="font-caption text-caption text-on-surface-variant">
                    {currentAdmin?.roleBadge || "Super Admin"}
                  </span>
                </div>
                <span className="material-symbols-outlined text-on-surface-variant text-[18px]">
                  expand_more
                </span>
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 bg-surface-container-lowest rounded-xl shadow-xl border border-outline-variant/30 py-1.5 z-50">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate("admin-settings");
                    }}
                    className="w-full px-4 py-2 text-left text-body-sm hover:bg-surface-container-low flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px] text-primary">
                      manage_accounts
                    </span>
                    Hồ sơ &amp; Bảo mật
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate("home");
                    }}
                    className="w-full px-4 py-2 text-left text-body-sm hover:bg-surface-container-low flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px] text-secondary">
                      storefront
                    </span>
                    Xem cửa hàng trực tuyến
                  </button>
                  <div className="border-t border-outline-variant/20 my-1" />
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      logoutAdmin();
                    }}
                    className="w-full px-4 py-2 text-left text-body-sm text-error hover:bg-error-container/30 flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">logout</span>
                    Đăng xuất
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="w-full pt-20 md:pt-22 bg-background px-4 md:px-space-lg flex-1">
          {children}
        </main>

        <footer className="w-full bg-surface-container-lowest py-space-md border-t border-outline-variant/20 mt-auto">
          <div className="px-4 md:px-space-lg flex flex-col sm:flex-row items-center justify-between gap-space-xs font-body-sm text-body-sm text-on-surface-variant">
            <span>© 2025 K&amp;M Admin Portal. Hệ thống quản trị thời trang cao cấp.</span>
            <span className="font-caption text-caption uppercase tracking-wider text-outline">
              Haute Couture &amp; Ready-to-wear Atelier
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
};
