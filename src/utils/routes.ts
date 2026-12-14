import type { AppView, NavView } from "../types";

/** Đường dẫn của từng trang. Trang chi tiết sản phẩm là /san-pham/:id. */
export const VIEW_PATHS: Record<NavView, string> = {
  home: "/",
  products: "/san-pham",
  "new-arrivals": "/hang-moi",
  bestsellers: "/ban-chay",
  collections: "/bo-suu-tap",
  cart: "/gio-hang",
  account: "/tai-khoan",
  "reset-password": "/dat-lai-mat-khau",
  "admin-login": "/admin/dang-nhap",
  "admin-dashboard": "/admin",
  "admin-products": "/admin/san-pham",
  "admin-add-product": "/admin/san-pham/them",
  "admin-orders": "/admin/don-hang",
  "admin-coupons": "/admin/ma-giam-gia",
  "admin-settings": "/admin/cai-dat",
};

const BY_PATH = new Map(Object.entries(VIEW_PATHS).map(([view, path]) => [path, view as AppView]));

export const productPath = (id: string) => `/san-pham/${encodeURIComponent(id)}`;

export function parsePath(pathname: string): { view: AppView; productId?: string } {
  const path = pathname.replace(/\/+$/, "") || "/";
  const view = BY_PATH.get(path);
  if (view) return { view };
  const m = path.match(/^\/san-pham\/([^/]+)$/);
  if (m) {
    try {
      return { view: "product", productId: decodeURIComponent(m[1]) };
    } catch {
      return { view: "not-found" };
    }
  }
  return { view: "not-found" };
}
