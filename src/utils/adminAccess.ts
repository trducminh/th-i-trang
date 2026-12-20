import type { AdminUser, AppView } from "../types";

type Role = AdminUser["roleKey"];

/** Trang quản trị nào được mở theo vai trò (super_admin vào được tất cả). */
const ACCESS: Partial<Record<AppView, Role[]>> = {
  "admin-dashboard": ["orders", "stylist"],
  "admin-products": ["orders", "stylist"],
  "admin-add-product": ["orders"],
  "admin-orders": ["orders", "stylist"],
  "admin-coupons": ["orders"],
  "admin-settings": ["orders", "stylist"],
};

export const canAccess = (admin: AdminUser | null, view: AppView) =>
  !!admin && (admin.roleKey === "super_admin" || (ACCESS[view] || []).includes(admin.roleKey));
