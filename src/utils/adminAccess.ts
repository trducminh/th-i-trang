import type { AdminUser, AppView } from "../types";

type Role = AdminUser["roleKey"];

/** Trang quản trị nào được mở theo vai trò (super_admin vào được tất cả). */
const ACCESS: Partial<Record<AppView, Role[]>> = {
  "admin-dashboard": ["inventory", "orders", "stylist"],
  "admin-products": ["inventory"],
  "admin-add-product": ["inventory"],
  "admin-orders": ["orders"],
  "admin-coupons": ["orders"],
  "admin-settings": ["inventory", "orders", "stylist"],
};

export const canAccess = (admin: AdminUser | null, view: AppView) =>
  !!admin && (admin.roleKey === "super_admin" || (ACCESS[view] || []).includes(admin.roleKey));
