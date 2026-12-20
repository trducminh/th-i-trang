import type {
  AdminCoupon,
  AdminRequest,
  AdminStats,
  AdminUser,
  CartItem,
  CategoryOption,
  CollectionCard,
  Coupon,
  CustomerProfile,
  HeroSlide,
  LookSet,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductReview,
  RevenueMonth,
} from "./types";

export type RowError = { row: number; message: string };
export type ApiError = Error & { errors?: RowError[] };

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${url}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error((data as { error?: string }).error || `Lỗi máy chủ (${res.status})`) as ApiError;
    err.errors = (data as { errors?: RowError[] }).errors;
    throw err;
  }
  return data as T;
}

const post = <T>(url: string, body: unknown) =>
  request<T>(url, { method: "POST", body: JSON.stringify(body) });
const patch = <T>(url: string, body: unknown) =>
  request<T>(url, { method: "PATCH", body: JSON.stringify(body) });

export interface BootstrapData {
  products: Product[];
  orders: Order[];
  admins: AdminUser[];
  heroSlides: HeroSlide[];
  collections: CollectionCard[];
  lookSets: LookSet[];
  categories: CategoryOption[];
  revenueMonths: RevenueMonth[];
  coupons: Coupon[];
}

export type NewProductInput = Omit<Product, "id" | "sku" | "soldCount" | "rating" | "reviewCount" | "createdAt" | "variants"> & {
  sku?: string;
  variants?: Product["variants"];
};

export interface CustomerSession {
  profile: CustomerProfile;
  wishlist: string[];
}

export interface NewOrderInput {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  city: string;
  note?: string;
  paymentMethod: PaymentMethod;
  coupon: string | null;
  items: Array<{ productId: string; size: string; colorName: string; quantity: number; lookSetId?: string }>;
}

export interface ProductPage {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const del = <T>(url: string) => request<T>(url, { method: "DELETE" });
const put = <T>(url: string, body: unknown) =>
  request<T>(url, { method: "PUT", body: JSON.stringify(body) });
const enc = encodeURIComponent;

const cartLine = (c: CartItem) => ({
  productId: c.productId,
  size: c.size,
  colorName: c.colorName,
  quantity: c.quantity,
  lookSetId: c.lookSetId,
});

export const api = {
  bootstrap: () => request<BootstrapData>("/bootstrap"),
  me: () => request<{ customer: CustomerSession | null; admin: AdminUser | null }>("/auth/me"),

  listProducts: (query: string, signal?: AbortSignal) => request<ProductPage>(`/products?${query}`, { signal }),
  createProduct: (p: NewProductInput) => post<Product>("/products", p),
  createProductsBulk: (items: NewProductInput[]) =>
    post<{ created: number; items: Product[] }>("/products/bulk", { items }),
  updateProduct: (id: string, p: Partial<Product>) => patch<Product>(`/products/${enc(id)}`, p),
  deleteProducts: (ids: string[]) =>
    post<{ deleted: number; hidden: number; hiddenIds: string[]; deletedIds: string[] }>("/products/delete", { ids }),
  checkSku: (sku: string, exclude?: string) =>
    request<{ available: boolean }>(`/products/check-sku?sku=${enc(sku)}${exclude ? `&exclude=${enc(exclude)}` : ""}`),
  addCategory: (name: string, group: "thoi-trang" | "phu-kien") => post<CategoryOption>("/categories", { name, group }),
  addCollection: (title: string, season: string) => post<CollectionCard>("/collections", { title, season }),
  uploadImage: (dataUrl: string) => post<{ url: string }>("/uploads", { dataUrl }),
  getReviews: (productId: string) => request<ProductReview[]>(`/products/${enc(productId)}/reviews`),
  addReview: (productId: string, rating: number, content: string) =>
    post<{ ok: true; product: Product }>(`/products/${enc(productId)}/reviews`, { rating, content }),

  createOrder: (o: NewOrderInput) => post<{ order: Order; products: Product[] }>("/orders", o),
  getOrders: (filter: { status?: string; payment?: string; from?: string; to?: string } = {}) => {
    const qs = new URLSearchParams(Object.entries(filter).filter(([, v]) => v) as [string, string][]).toString();
    return request<Order[]>(`/orders${qs ? `?${qs}` : ""}`);
  },
  updateOrderStatus: (id: string, status: OrderStatus) => patch<Order>(`/orders/${enc(id)}/status`, { status }),
  confirmPayment: (id: string) => patch<Order>(`/orders/${enc(id)}/payment`, {}),
  stats: (period: "day" | "week" | "month") => request<AdminStats>(`/admin/stats?period=${period}`),

  adminCoupons: () => request<AdminCoupon[]>("/admin/coupons"),
  createCoupon: (c: Partial<AdminCoupon>) => post<AdminCoupon>("/admin/coupons", c),
  updateCoupon: (id: number, c: Partial<AdminCoupon>) => patch<AdminCoupon>(`/admin/coupons/${id}`, c),
  deleteCoupon: (id: number) => del<{ ok: true; softDeleted: boolean }>(`/admin/coupons/${id}`),

  loginCustomer: (email: string, password: string) => post<CustomerSession>("/customers/login", { email, password }),
  registerCustomer: (input: { name: string; email: string; phone: string; password: string }) =>
    post<CustomerSession>("/customers/register", input),
  logoutCustomer: () => post<{ ok: true }>("/customers/logout", {}),
  forgotPassword: (email: string) => post<{ ok: true; mailConfigured: boolean }>("/password/forgot", { email }),
  resetPassword: (token: string, password: string) =>
    post<{ ok: true; kind: "admin" | "customer" }>("/password/reset", { token, password }),
  myCart: () => request<CartItem[]>("/customers/me/cart"),
  saveCart: (items: CartItem[]) => put<CartItem[]>("/customers/me/cart", { items: items.map(cartLine) }),
  mergeCart: (items: CartItem[]) => post<CartItem[]>("/customers/me/cart/merge", { items: items.map(cartLine) }),
  myOrders: () => request<Order[]>("/customers/me/orders"),
  cancelMyOrder: (id: string) => post<{ order: Order; products: Product[] }>(`/customers/me/orders/${enc(id)}/cancel`, {}),
  saveMeasurements: (m: Record<string, string>) => put<CustomerSession>("/customers/me/measurements", m),
  addFavorite: (productId: string) => post<{ ok: true }>("/customers/me/favorites", { productId }),
  removeFavorite: (productId: string) => del<{ ok: true }>(`/customers/me/favorites/${enc(productId)}`),

  loginAdmin: (email: string, password: string) => post<AdminUser>("/admins/login", { email, password }),
  logoutAdmin: () => post<{ ok: true }>("/admins/logout", {}),
  changeAdminPassword: (oldPassword: string, newPassword: string) =>
    post<{ ok: true }>("/admins/me/password", { oldPassword, newPassword }),
  createAdmin: (a: Partial<AdminUser>) => post<{ admin: AdminUser; emailSent: boolean; inviteUrl?: string }>("/admins", a),
  updateAdmin: (id: string, a: Partial<AdminUser>) => patch<AdminUser>(`/admins/${enc(id)}`, a),
  deleteAdmin: (id: string) => del<{ ok: true }>(`/admins/${enc(id)}`),

  requestAdminAccount: (input: { name: string; email: string; phone: string; roleKey: AdminRequest["roleKey"]; password: string }) =>
    post<{ ok: true }>("/admin-requests", input),
  getAdminRequests: () => request<AdminRequest[]>("/admin-requests"),
  approveAdminRequest: (id: number) =>
    post<{ admin: AdminUser; emailSent: boolean }>(`/admin-requests/${id}/approve`, {}),
  rejectAdminRequest: (id: number, reason?: string) =>
    post<{ ok: true; emailSent: boolean }>(`/admin-requests/${id}/reject`, { reason }),
};
