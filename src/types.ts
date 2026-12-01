export type AppView =
  | "home"
  | "products"
  | "new-arrivals"
  | "bestsellers"
  | "collections"
  | "cart"
  | "account"
  | "admin-login"
  | "admin-dashboard"
  | "admin-products"
  | "admin-add-product"
  | "admin-settings";

export type ProductCategoryKey =
  | "ao-blazer"
  | "quan-tay"
  | "vay-dam"
  | "trang-suc"
  | "kinh-mat"
  | "tui-xach"
  | "phu-kien";

export type ProductBadge = "MỚI" | "BÁN CHẠY" | "GIỚI HẠN" | "TIÊU CHUẨN" | "MẪU THỬ" | string;

export interface ProductColorOption {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: ProductCategoryKey;
  categoryLabel: string;
  filterGroup: "ao-dam" | "quan-tay" | "phu-kien";
  collectionTag: "ss25" | "fw24" | "capsule" | "evening";
  price: number;
  originalPrice?: number;
  discountBadge?: string;
  badge?: ProductBadge;
  isNew?: boolean;
  isBestseller?: boolean;
  bestsellerRank?: number;
  bestsellerTab?: "women" | "accessories";
  soldCount: number;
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
  active: boolean;
  bespokeSupport: boolean;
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
}

export type OrderStatus =
  | "Hoàn thành"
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
  category: "ss25" | "fw24" | "capsule" | "evening";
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
  roleKey: "super_admin" | "inventory" | "orders" | "stylist";
  branch: string;
  joinedAt: string;
  lastLogin: string;
  ipAddress: string;
  avatar: string;
  active: boolean;
  online: boolean;
  isOwner?: boolean;
}

export interface CustomerProfile {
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
