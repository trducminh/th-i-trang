export type AppView =
  | "home"
  | "products"
  | "product"
  | "not-found"
  | "reset-password"
  | "new-arrivals"
  | "bestsellers"
  | "collections"
  | "cart"
  | "account"
  | "admin-login"
  | "admin-dashboard"
  | "admin-products"
  | "admin-add-product"
  | "admin-orders"
  | "admin-coupons"
  | "admin-settings";

/** Trang mở được bằng navigate(); trang chi tiết sản phẩm dùng openProductPage(). */
export type NavView = Exclude<AppView, "product" | "not-found">;

export type ProductCategoryKey =
  | "ao-blazer"
  | "quan-tay"
  | "vay-dam"
  | "trang-suc"
  | "kinh-mat"
  | "tui-xach"
  | "phu-kien"
  | `dm-${number}`;

export type CollectionTag = "ss25" | "fw24" | "capsule" | "evening" | `bst-${number}`;

export interface CategoryOption {
  key: ProductCategoryKey;
  label: string;
  group: "ao-dam" | "quan-tay" | "phu-kien";
}

export type ProductBadge = "MỚI" | "BÁN CHẠY" | "GIỚI HẠN" | "TIÊU CHUẨN" | "MẪU THỬ" | string;

export interface ProductColorOption {
  name: string;
  hex: string;
}

export interface ProductVariant {
  size: string;
  color: string;
  stock: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: ProductCategoryKey;
  categoryLabel: string;
  filterGroup: "ao-dam" | "quan-tay" | "phu-kien";
  collectionTag: CollectionTag;
  price: number;
  originalPrice?: number;
  discountBadge?: string;
  badge?: ProductBadge;
  isNew?: boolean;
  isBestseller?: boolean;
  bestsellerRank?: number;
  bestsellerTab?: "women" | "accessories";
  soldCount: number;
  soldLast30Days?: number;
  soldPrev30Days?: number;
  stock: number;
  maxStock: number;
  rating: number;
  reviewCount: number;
  material: string;
  description: string;
  image: string;
  gallery?: string[];
  sizes: string[];
  colors: ProductColorOption[];
  /** Tồn kho từng biến thể size x màu */
  variants: ProductVariant[];
  active: boolean;
  createdAt: string;
}

export interface CartItem {
  key: string;
  productId: string;
  sku: string;
  name: string;
  subtitle: string;
  image: string;
  size: string;
  colorName: string;
  colorHex: string;
  price: number;
  quantity: number;
  note?: string;
  /** Mua theo bộ lookbook (giảm 10%) */
  lookSetId?: string;
}

export type OrderStatus =
  | "Hoàn thành"
  | "Đang chuẩn bị"
  | "Đang giao hàng"
  | "Chờ xác nhận"
  | "Đã hủy";

export type PaymentMethod = "cod" | "vietqr" | "card" | "ewallet";

export interface OrderItemSummary {
  productId: string;
  name: string;
  sku: string;
  size: string;
  colorName: string;
  quantity: number;
  price: number;
  image: string;
}

export interface Order {
  id: string;
  customerId?: string;
  createdAt?: string;
  paymentStatus?: string;
  customerName: string;
  customerInitials: string;
  customerPhone: string;
  customerEmail?: string;
  shippingAddress: string;
  city: string;
  note?: string;
  date: string;
  paymentMethod: PaymentMethod;
  paymentLabel: string;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  items: OrderItemSummary[];
}

export interface CollectionCard {
  id: string;
  category: CollectionTag;
  seasonBadge: string;
  designCount: number;
  tagLeft: string;
  dateLabel: string;
  title: string;
  description: string;
  fabricNote: string;
  shortCode: string;
  paletteLabel: string;
  swatches: string[];
  badgeColorClass: string;
  image: string;
}

export interface LookSetItem {
  id: string;
  productId: string;
  indexLabel: string;
  name: string;
  spec: string;
  price: number;
  sizeNote: string;
  image: string;
  hotspotStyle?: { top?: string; bottom?: string; left?: string };
}

export interface LookSet {
  id: string;
  navLabel: string;
  badgeLabel: string;
  badgeClass: string;
  occasion: string;
  title: string;
  description: string;
  mainImage: string;
  lookTag: string;
  salePrice: number;
  originalTotal: number;
  items: LookSetItem[];
}

export interface AdminUser {
  id: string;
  uuid: string;
  name: string;
  email: string;
  phone: string;
  roleTitle: string;
  roleBadge: string;
  roleKey: "super_admin" | "orders" | "stylist";
  branch: string;
  joinedAt: string;
  lastLogin: string;
  ipAddress: string;
  avatar: string;
  active: boolean;
  online: boolean;
  isOwner?: boolean;
}

/** Yêu cầu cấp tài khoản quản trị đang chờ Super Admin duyệt */
export interface AdminRequest {
  id: number;
  name: string;
  email: string;
  phone: string;
  roleKey: Exclude<AdminUser["roleKey"], "super_admin">;
  roleBadge: string;
  createdAt: string;
}

export interface CustomerProfile {
  /** ma_khach_hang trong MySQL */
  id?: string;
  name: string;
  email: string;
  phone: string;
  tier: string;
  points: number;
  measurements: {
    height: string;
    weight: string;
    bust: string;
    waist: string;
    hip: string;
  };
}

export interface ToastNotification {
  id: string;
  message: string;
  type: "success" | "info" | "error" | "warning";
}

export interface HeroSlide {
  id: string;
  tag: string;
  title: string;
  description: string;
  image: string;
  primaryCta: string;
  primaryTarget: NavView;
  secondaryCta: string;
}

export interface RevenueMonth {
  label: string;
  revenue: number;
  orders: number;
  isPeak?: boolean;
  projected?: boolean;
}

export interface Coupon {
  code: string;
  description: string;
  type: "percent" | "amount";
  /** Phần trăm giảm, bằng 0 nếu type là "amount" */
  percent: number;
  /** Số tiền giảm, bằng 0 nếu type là "percent" */
  amount: number;
  minOrder: number;
  maxDiscount: number | null;
}

export interface ProductReview {
  id: number;
  author: string;
  rating: number;
  content: string;
  size?: string;
  color?: string;
  verified: boolean;
  date: string;
}

export interface AdminCoupon {
  id: number;
  code: string;
  description: string;
  type: "percent" | "amount";
  percent: number;
  amount: number;
  minOrder: number;
  maxDiscount: number | null;
  usageLimit: number | null;
  used: number;
  startsAt: string | null;
  endsAt: string | null;
  active: boolean;
}

export interface AdminStats {
  period: "day" | "week" | "month";
  from: string;
  to: string;
  revenue: number;
  orders: number;
  avgOrderValue: number;
  prevRevenue: number;
  prevOrders: number;
  statusCounts: Record<OrderStatus, number>;
  topProducts: Array<{ id: string; name: string; image: string; sold: number; revenue: number }>;
  lowStock: Array<{ id: string; name: string; sku: string; image: string; stock: number; maxStock: number }>;
  revenueMonths: RevenueMonth[];
}
