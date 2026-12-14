/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from "react";
import { BrowserRouter } from "react-router";
import { StoreProvider, useStore } from "./context/StoreContext";
import { ToastContainer } from "./components/common/ToastContainer";
import { StoreHeader } from "./components/storefront/StoreHeader";
import { StoreFooter } from "./components/storefront/StoreFooter";
import { StoreModals } from "./components/storefront/StoreModals";
import { HomeView } from "./components/storefront/HomeView";
import { ProductListView } from "./components/storefront/ProductListView";
import { ProductDetailView } from "./components/storefront/ProductDetailView";
import { ResetPasswordView } from "./components/storefront/ResetPasswordView";
import { NewArrivalsView } from "./components/storefront/NewArrivalsView";
import { BestSellersView } from "./components/storefront/BestSellersView";
import { CollectionsView } from "./components/storefront/CollectionsView";
import { CartView } from "./components/storefront/CartView";
import { AccountView } from "./components/storefront/AccountView";
import { StylistAIWidget } from "./components/StylistAIWidget";
import { AdminLoginView } from "./components/admin/AdminLoginView";
import { AdminLayout } from "./components/admin/AdminLayout";
import { AdminDashboardView } from "./components/admin/AdminDashboardView";
import { AdminProductsView } from "./components/admin/AdminProductsView";
import { AdminAddProductView } from "./components/admin/AdminAddProductView";
import { AdminSettingsView } from "./components/admin/AdminSettingsView";
import { AdminOrdersView } from "./components/admin/AdminOrdersView";
import { AdminCouponsView } from "./components/admin/AdminCouponsView";
import { canAccess } from "./utils/adminAccess";

const DataStatusScreen: React.FC = () => {
  const { dataLoading, dataError, reloadData } = useStore();
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface text-on-surface p-6">
      {dataLoading ? (
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <p className="text-sm text-on-surface-variant">Đang tải dữ liệu từ MySQL…</p>
        </div>
      ) : (
        <div className="max-w-lg w-full rounded-xl border border-outline-variant bg-surface-container-low p-6 space-y-4">
          <h1 className="text-xl font-semibold">Không tải được dữ liệu cửa hàng</h1>
          <p className="text-sm text-error">{dataError}</p>
          <ol className="text-sm text-on-surface-variant list-decimal pl-5 space-y-1">
            <li>Đảm bảo database <code>web_thoi_trang_ai</code> đã có bảng và dữ liệu (file <code>database/du_lieu_web_thoi_trang_ai.sql</code>).</li>
            <li>Điền <code>DB_USER</code>, <code>DB_PASSWORD</code> đúng trong file <code>.env</code>.</li>
            <li>Khởi động lại server (<code>npm run dev</code>).</li>
          </ol>
          <button
            onClick={() => reloadData()}
            className="px-4 py-2 rounded bg-primary text-on-primary text-sm font-medium"
          >
            Thử lại
          </button>
        </div>
      )}
    </div>
  );
};

const AppRouter: React.FC = () => {
  const { view, navigate, dataLoading, dataError, authLoading, products, currentAdmin } = useStore();

  if (products.length === 0 && (dataLoading || dataError)) {
    return <DataStatusScreen />;
  }

  const isAdminView = view.startsWith("admin-") && view !== "admin-login";

  if (isAdminView && !currentAdmin && authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <div className="w-10 h-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (view === "admin-login" || (isAdminView && !currentAdmin)) {
    return (
      <>
        <ToastContainer />
        <AdminLoginView />
      </>
    );
  }

  if (isAdminView) {
    return (
      <>
        <ToastContainer />
        <AdminLayout>
          {!canAccess(currentAdmin, view) ? (
            <div className="p-8 text-center text-on-surface-variant">
              Tài khoản <strong>{currentAdmin?.roleBadge}</strong> không có quyền truy cập trang này.
            </div>
          ) : (
            <>
          {view === "admin-dashboard" && <AdminDashboardView />}
          {view === "admin-orders" && <AdminOrdersView />}
          {view === "admin-coupons" && <AdminCouponsView />}
          {view === "admin-products" && <AdminProductsView />}
          {view === "admin-add-product" && <AdminAddProductView />}
          {view === "admin-settings" && <AdminSettingsView />}
            </>
          )}
        </AdminLayout>
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface antialiased">
      <ToastContainer />
      <StoreHeader />
      <main className="w-full bg-surface flex-1 pt-[120px]">
        {view === "home" && <HomeView />}
        {view === "products" && <ProductListView />}
        {view === "product" && <ProductDetailView />}
        {view === "reset-password" && <ResetPasswordView />}
        {view === "not-found" && (
          <section className="py-24 px-6 text-center space-y-4">
            <h1 className="font-headline-lg text-headline-lg text-primary">Không tìm thấy trang</h1>
            <button type="button" onClick={() => navigate("home")} className="px-6 py-2.5 rounded bg-primary text-on-primary text-label-md font-semibold">
              Về trang chủ
            </button>
          </section>
        )}
        {view === "new-arrivals" && <NewArrivalsView />}
        {view === "bestsellers" && <BestSellersView />}
        {view === "collections" && <CollectionsView />}
        {view === "cart" && <CartView />}
        {view === "account" && <AccountView />}
      </main>
      <StoreFooter />
      <StoreModals />
      <StylistAIWidget />
    </div>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <AppRouter />
      </StoreProvider>
    </BrowserRouter>
  );
}
