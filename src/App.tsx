/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from "react";
import { StoreProvider, useStore } from "./context/StoreContext";
import { ToastContainer } from "./components/common/ToastContainer";
import { StoreHeader } from "./components/storefront/StoreHeader";
import { StoreFooter } from "./components/storefront/StoreFooter";
import { StoreModals } from "./components/storefront/StoreModals";
import { HomeView } from "./components/storefront/HomeView";
import { ProductListView } from "./components/storefront/ProductListView";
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

const AppRouter: React.FC = () => {
  const { view } = useStore();

  if (view === "admin-login") {
    return (
      <>
        <ToastContainer />
        <AdminLoginView />
      </>
    );
  }

  if (
    view === "admin-dashboard" ||
    view === "admin-products" ||
    view === "admin-add-product" ||
    view === "admin-settings"
  ) {
    return (
      <>
        <ToastContainer />
        <AdminLayout>
          {view === "admin-dashboard" && <AdminDashboardView />}
          {view === "admin-products" && <AdminProductsView />}
          {view === "admin-add-product" && <AdminAddProductView />}
          {view === "admin-settings" && <AdminSettingsView />}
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
    <StoreProvider>
      <AppRouter />
    </StoreProvider>
  );
}
