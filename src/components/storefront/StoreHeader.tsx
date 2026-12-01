import React, { useState } from "react";
import { useStore } from "../../context/StoreContext";
import { AppView } from "../../types";

const NAV_LINKS: Array<{ label: string; view: AppView }> = [
  { label: "Trang chủ", view: "home" },
  { label: "Danh sách sản phẩm", view: "products" },
  { label: "Sản phẩm mới", view: "new-arrivals" },
  { label: "Bán chạy", view: "bestsellers" },
  { label: "Bộ sưu tập", view: "collections" },
];

const TRENDING_TAGS = [
  "Blazer linen",
  "Đầm lụa midi",
  "Quần tây wool",
  "Túi da bò",
];

export const StoreHeader: React.FC = () => {
  const {
    view,
    navigate,
    searchQuery,
    setSearchQuery,
    cartCount,
    customer,
    openCartDrawer,
    openAuthModal,
  } = useStore();

  const [showTrending, setShowTrending] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowTrending(false);
    if (view !== "products") {
      navigate("products");
    }
  };

  const handleQuickTag = (tag: string) => {
    setSearchQuery(tag);
    setShowTrending(false);
    navigate("products");
  };

  return (
    <header className="fixed top-0 left-0 w-full z-50 bg-surface-container-lowest/95 backdrop-blur-md shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
      {/* Tier 1: Logo, Search, Utilities */}
      <div className="w-full bg-surface-container-lowest border-b border-outline-variant/30">
        <div className="h-[72px] max-w-[1440px] mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop flex items-center justify-between gap-gutter">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => navigate("home")}
            className="flex items-center gap-space-sm group flex-shrink-0 text-left"
          >
            <div className="w-10 h-10 rounded bg-primary-container text-on-primary flex items-center justify-center font-bold font-title-md tracking-wider flex-shrink-0 shadow-sm">
              KM
            </div>
            <div className="flex flex-col">
              <span className="font-title-md text-title-md text-primary tracking-tight font-bold uppercase group-hover:text-primary-container transition-colors">
                K&amp;M
              </span>
              <span className="font-caption text-caption text-secondary tracking-widest uppercase">
                FASHION &amp; READY-TO-WEAR
              </span>
            </div>
          </button>

          {/* Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex flex-1 max-w-[560px] mx-space-lg relative"
          >
            <div className="flex items-center w-full bg-surface-container-low px-space-md py-2.5 rounded gap-space-sm border border-transparent focus-within:border-primary focus-within:bg-surface-container-lowest transition-all">
              <span className="material-symbols-outlined text-outline text-[20px]">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setShowTrending(true)}
                onBlur={() => setTimeout(() => setShowTrending(false), 200)}
                placeholder="Tìm kiếm thiết kế, mẫu trang phục hoặc chất liệu..."
                className="bg-transparent border-0 outline-none text-body-sm font-body-sm text-on-surface placeholder:text-outline w-full focus:ring-0"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-outline hover:text-on-surface p-0.5"
                  aria-label="Xóa từ khóa"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    close
                  </span>
                </button>
              )}
              <button
                type="submit"
                title="Tìm kiếm"
                className="text-primary hover:text-primary-container p-1 rounded"
              >
                <span className="material-symbols-outlined text-[18px]">
                  arrow_forward
                </span>
              </button>
            </div>

            {showTrending && (
              <div className="absolute top-full left-0 right-0 mt-1.5 p-3 bg-surface-container-lowest border border-outline-variant/30 rounded shadow-lg z-50">
                <div className="text-caption font-caption text-outline uppercase tracking-wider mb-2 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px] text-primary">
                    trending_up
                  </span>
                  Tìm kiếm phổ biến
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {TRENDING_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onMouseDown={() => handleQuickTag(tag)}
                      className="px-2.5 py-1 bg-surface-container text-body-sm text-on-surface hover:bg-primary-fixed/40 hover:text-primary rounded-full transition-colors"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </form>

          {/* Right Actions */}
          <div className="flex items-center gap-space-sm md:gap-space-md flex-shrink-0">
            <button
              type="button"
              onClick={() => navigate("products")}
              className="md:hidden flex items-center justify-center p-space-xs text-on-surface-variant hover:text-primary transition-colors"
              aria-label="Tìm kiếm"
            >
              <span className="material-symbols-outlined text-[24px]">
                search
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (customer) {
                  navigate("account");
                } else {
                  openAuthModal();
                }
              }}
              title="Tài khoản cá nhân"
              className="hidden sm:flex items-center gap-space-xs text-on-surface-variant hover:text-primary transition-colors px-space-xs py-space-xs group"
            >
              <div className="w-10 h-10 rounded-full bg-surface-container-low group-hover:bg-primary-fixed/40 flex items-center justify-center transition-colors text-primary">
                <span className="material-symbols-outlined text-[22px]">
                  person
                </span>
              </div>
              <div className="hidden lg:flex flex-col text-left">
                <span className="font-caption text-caption text-outline leading-tight">
                  {customer ? customer.tier : "Xin chào"}
                </span>
                <span className="font-label-md text-label-md font-semibold text-on-surface group-hover:text-primary transition-colors">
                  {customer ? customer.name : "Tài khoản"}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={openCartDrawer}
              className="relative flex items-center gap-space-xs text-on-surface-variant hover:text-primary transition-colors px-space-xs py-space-xs group"
            >
              <div className="relative w-10 h-10 rounded-full bg-surface-container-low group-hover:bg-primary-fixed/40 flex items-center justify-center transition-colors text-primary">
                <span className="material-symbols-outlined text-[22px]">
                  shopping_bag
                </span>
                <span className="absolute -top-1 -right-1 bg-tertiary-fixed-dim text-on-secondary-fixed font-label-sm text-caption px-1.5 py-0.5 rounded-full min-w-[18px] text-center font-bold shadow-sm">
                  {cartCount}
                </span>
              </div>
              <div className="hidden lg:flex flex-col text-left">
                <span className="font-caption text-caption text-outline leading-tight">
                  Giỏ hàng
                </span>
                <span className="font-label-md text-label-md font-semibold text-on-surface group-hover:text-primary transition-colors">
                  {cartCount} món
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate("admin-login")}
              title="Cổng quản trị K&M Admin"
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface-container-low hover:bg-primary-fixed/30 text-on-surface-variant hover:text-primary font-label-sm text-label-sm uppercase tracking-wider transition-colors border border-outline-variant/40"
            >
              <span className="material-symbols-outlined text-[16px]">
                admin_panel_settings
              </span>
              <span>Admin</span>
            </button>

            <button
              type="button"
              aria-label="Menu điều hướng"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden flex items-center justify-center p-space-xs text-on-surface-variant hover:text-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[26px]">
                {mobileMenuOpen ? "close" : "menu"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Tier 2: Category Navigation */}
      <div className="w-full bg-surface-container-lowest border-b border-outline-variant/30 shadow-sm overflow-x-auto no-scrollbar">
        <div className="max-w-[1440px] mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop flex items-center justify-between">
          <nav className="flex items-center gap-space-lg md:gap-space-xl h-12 whitespace-nowrap min-w-max">
            {NAV_LINKS.map((link) => {
              const isActive = view === link.view;
              return (
                <button
                  key={link.view}
                  type="button"
                  onClick={() => navigate(link.view)}
                  aria-current={isActive ? "page" : undefined}
                  className={`h-full flex items-center font-title-md text-[14px] md:text-title-md transition-colors border-b-2 ${
                    isActive
                      ? "text-primary font-bold border-primary"
                      : "text-on-surface-variant hover:text-primary border-transparent"
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-4 text-caption font-caption uppercase tracking-widest text-secondary font-semibold shrink-0">
            <button
              type="button"
              onClick={() => navigate("cart")}
              className={`hover:text-primary transition-colors flex items-center gap-1 ${
                view === "cart" ? "text-primary font-bold" : ""
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">
                receipt_long
              </span>
              <span>Thanh toán ({cartCount})</span>
            </button>
            <span className="w-1.5 h-1.5 rounded-full bg-secondary inline-block" />
            <span>Atelier Ready-to-Wear</span>
          </div>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-surface-container-lowest border-b border-outline-variant/30 shadow-xl px-margin-mobile py-4 space-y-3">
          <form onSubmit={handleSearchSubmit} className="flex items-center bg-surface-container-low px-3 py-2 rounded gap-2">
            <span className="material-symbols-outlined text-outline text-[18px]">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm thiết kế, chất liệu..."
              className="bg-transparent border-0 outline-none text-body-sm w-full"
            />
          </form>
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <button
                key={link.view}
                type="button"
                onClick={() => {
                  navigate(link.view);
                  setMobileMenuOpen(false);
                }}
                className={`text-left px-3 py-2 rounded font-label-md text-label-md ${
                  view === link.view
                    ? "bg-primary-fixed/40 text-primary font-bold"
                    : "text-on-surface"
                }`}
              >
                {link.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                navigate("account");
                setMobileMenuOpen(false);
              }}
              className="text-left px-3 py-2 rounded font-label-md text-label-md text-on-surface"
            >
              Tài khoản thành viên
            </button>
            <button
              type="button"
              onClick={() => {
                navigate("cart");
                setMobileMenuOpen(false);
              }}
              className="text-left px-3 py-2 rounded font-label-md text-label-md text-on-surface"
            >
              Giỏ hàng &amp; Thanh toán ({cartCount})
            </button>
            <button
              type="button"
              onClick={() => {
                navigate("admin-login");
                setMobileMenuOpen(false);
              }}
              className="text-left px-3 py-2 rounded font-label-md text-label-md text-primary font-semibold bg-surface-container-low"
            >
              K&amp;M Admin Portal
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
