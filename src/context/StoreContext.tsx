import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useLocation, useNavigate } from "react-router";
import {
  AdminUser,
  AppView,
  CartItem,
  CategoryOption,
  CollectionCard,
  Coupon,
  CustomerProfile,
  HeroSlide,
  LookSet,
  NavView,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  RevenueMonth,
  ToastNotification,
} from "../types";
import { api, NewProductInput } from "../api";
import { formatVND } from "../utils/format";
import { parsePath, productPath, VIEW_PATHS } from "../utils/routes";

interface StoreContextValue {
  view: AppView;
  /** Mã sản phẩm trên URL /san-pham/:id */
  routeProductId?: string;
  navigate: (view: NavView, query?: Record<string, string>) => void;
  openProductPage: (productId: string) => void;
  /** Đang khôi phục phiên đăng nhập từ cookie */
  authLoading: boolean;
  searchQuery: string;
  setSearchQuery: (q: string) => void;

  /** Dữ liệu tải từ MySQL */
  dataLoading: boolean;
  dataError: string | null;
  reloadData: () => Promise<void>;
  heroSlides: HeroSlide[];
  collections: CollectionCard[];
  lookSets: LookSet[];
  revenueMonths: RevenueMonth[];
  categories: CategoryOption[];
  addCategory: (name: string, group: "thoi-trang" | "phu-kien") => Promise<CategoryOption | null>;
  addCollection: (title: string, season: string) => Promise<CollectionCard | null>;

  products: Product[];
  addProduct: (p: NewProductInput) => Promise<Product | null>;
  addProducts: (items: NewProductInput[]) => Promise<Product[]>;
  updateProduct: (id: string, patch: Partial<Product>) => Promise<void>;
  deleteProducts: (ids: string[]) => Promise<void>;

  cart: CartItem[];
  addToCart: (
    product: Product,
    options?: { size?: string; colorName?: string; colorHex?: string; quantity?: number; note?: string }
  ) => void;
  addLookSetToCart: (
    lookSetId: string,
    setName: string,
    items: Array<{ productId: string; name: string; price: number; image: string; size: string }>,
    discountedTotal: number
  ) => void;
  /** Tồn kho của một biến thể (size, màu) */
  stockFor: (productId: string, size: string, colorName: string) => number;
  updateCartQty: (key: string, delta: number) => void;
  removeCartItem: (key: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  appliedCoupon: string | null;
  /** true khi mã đang áp dụng do hệ thống tự chọn (mã giảm nhiều nhất) */
  couponAuto: boolean;
  coupons: Coupon[];
  /** Mức giảm ("10%" hoặc "50.000 đ") và số tiền giảm thực tế của mã đang áp dụng */
  couponLabel: string;
  couponDiscount: number;
  applyCouponCode: (code: string) => boolean;
  removeCouponCode: () => void;

  wishlist: string[];
  toggleWishlist: (productId: string) => void;

  orders: Order[];
  customerOrders: Order[];
  cancelMyOrder: (orderId: string) => Promise<void>;
  setProductInList: (p: Product) => void;
  placeOrder: (input: {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    shippingAddress: string;
    city: string;
    note?: string;
    paymentMethod: PaymentMethod;
  }) => Promise<{ order: Order } | null>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<Order | null>;
  confirmOrderPayment: (orderId: string) => Promise<Order | null>;

  customer: CustomerProfile | null;
  loginCustomer: (email: string, password: string) => Promise<boolean>;
  registerCustomer: (input: { name: string; email: string; phone: string; password: string }) => Promise<boolean>;
  logoutCustomer: () => void;
  updateCustomerMeasurements: (m: CustomerProfile["measurements"]) => Promise<void>;

  admins: AdminUser[];
  currentAdmin: AdminUser | null;
  loginAdmin: (email: string, password: string) => Promise<boolean>;
  logoutAdmin: () => void;
  updateCurrentAdminProfile: (patch: Partial<AdminUser>) => Promise<void>;
  changeAdminPassword: (oldPassword: string, newPassword: string) => Promise<boolean>;
  addAdminUser: (input: {
    name: string;
    email: string;
    phone: string;
    roleLabel: string;
    branch: string;
  }) => Promise<{ inviteUrl?: string } | null>;
  approveAdminRequest: (id: number, name: string) => Promise<boolean>;
  toggleAdminActive: (id: string) => Promise<void>;
  deleteAdminUser: (id: string) => Promise<void>;

  isCartDrawerOpen: boolean;
  openCartDrawer: () => void;
  closeCartDrawer: () => void;

  quickViewProduct: Product | null;
  openQuickView: (p: Product) => void;
  closeQuickView: () => void;

  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;

  isLookbookModalOpen: boolean;
  openLookbookModal: () => void;
  closeLookbookModal: () => void;

  isStylistOpen: boolean;
  openStylist: (initialPrompt?: string) => void;
  closeStylist: () => void;
  stylistPendingPrompt: string | null;
  clearStylistPendingPrompt: () => void;

  toasts: ToastNotification[];
  showToast: (message: string, type?: ToastNotification["type"]) => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const errMsg = (err: unknown) =>
  err instanceof Error ? err.message : "Không thể kết nối máy chủ.";

const couponText = (c: Coupon) => (c.type === "amount" ? formatVND(c.amount) : `${c.percent}%`);
const couponDiscountOf = (c: Coupon, subtotal: number) =>
  subtotal < c.minOrder
    ? 0
    : c.type === "amount"
      ? Math.min(c.amount, subtotal)
      : Math.min(Math.round((subtotal * c.percent) / 100), c.maxDiscount ?? Number.POSITIVE_INFINITY);

const CART_KEY = "km_cart_v1";
const loadCart = (): CartItem[] => {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

/** Yêu thích của khách chưa đăng nhập; được gộp vào tài khoản khi đăng nhập. */
const WISHLIST_KEY = "km_wishlist_v1";
const loadGuestWishlist = (): string[] => {
  try {
    const list = JSON.parse(localStorage.getItem(WISHLIST_KEY) || "[]");
    return Array.isArray(list) ? list.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
};
const saveGuestWishlist = (ids: string[]) => {
  try {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(ids));
  } catch {
    /* bộ nhớ trình duyệt đầy hoặc bị chặn */
  }
};
const mergeGuestWishlist = async (saved: string[]) => {
  const extra = loadGuestWishlist().filter((id) => !saved.includes(id));
  const results = await Promise.allSettled(extra.map((id) => api.addFavorite(id)));
  saveGuestWishlist([]);
  return [...saved, ...extra.filter((_, i) => results[i].status === "fulfilled")];
};

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const location = useLocation();
  const routerNavigate = useNavigate();
  const { view, productId: routeProductId } = parsePath(location.pathname);
  const [authLoading, setAuthLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>([]);
  const [collections, setCollections] = useState<CollectionCard[]>([]);
  const [lookSets, setLookSets] = useState<LookSet[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [revenueMonths, setRevenueMonths] = useState<RevenueMonth[]>([]);

  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>(loadCart);
  // auto: tự chọn mã giảm nhiều nhất; manual: mã khách nhập; off: khách đã gỡ mã
  const [couponMode, setCouponMode] = useState<"auto" | "manual" | "off">("auto");
  const [chosenCoupon, setChosenCoupon] = useState<string | null>(null);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [wishlist, setWishlist] = useState<string[]>(loadGuestWishlist);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);

  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [currentAdmin, setCurrentAdmin] = useState<AdminUser | null>(null);

  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(
    null
  );
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isLookbookModalOpen, setIsLookbookModalOpen] = useState(false);
  const [isStylistOpen, setIsStylistOpen] = useState(false);
  const [stylistPendingPrompt, setStylistPendingPrompt] = useState<
    string | null
  >(null);

  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  const showToast = useCallback(
    (message: string, type: ToastNotification["type"] = "info") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const reloadData = useCallback(async () => {
    setDataLoading(true);
    try {
      const data = await api.bootstrap();
      setProducts(data.products);
      setOrders(data.orders);
      setAdmins(data.admins);
      setHeroSlides(data.heroSlides);
      setCollections(data.collections);
      setLookSets(data.lookSets);
      setCategories(data.categories ?? []);
      setRevenueMonths(data.revenueMonths);
      setCoupons(data.coupons);
      setCurrentAdmin((prev) =>
        prev ? data.admins.find((a) => a.id === prev.id) || null : null
      );
      setDataError(null);
    } catch (err) {
      setDataError(errMsg(err));
    } finally {
      setDataLoading(false);
    }
  }, []);

  /** Giỏ đã đồng bộ với DB gần nhất; null khi chưa tải xong giỏ của thành viên. */
  const syncedCart = useRef<string | null>(null);
  const adoptCart = (items: CartItem[]) => {
    syncedCart.current = JSON.stringify(items);
    setCart(items);
  };

  useEffect(() => {
    reloadData();
    api
      .me()
      .then(({ customer: c, admin }) => {
        if (c) {
          api.myCart().then(adoptCart).catch(() => undefined);
          setCustomer(c.profile);
          setWishlist(c.wishlist);
          api.myOrders().then(setCustomerOrders).catch(() => undefined);
        }
        if (admin) setCurrentAdmin(admin);
      })
      .catch(() => undefined)
      .finally(() => setAuthLoading(false));
  }, [reloadData]);

  // Thành viên: lưu giỏ vào DB sau mỗi thay đổi
  useEffect(() => {
    if (!customer || syncedCart.current === null) return;
    const snapshot = JSON.stringify(cart);
    if (snapshot === syncedCart.current) return;
    const timer = setTimeout(() => {
      api
        .saveCart(cart)
        .then(() => {
          if (syncedCart.current !== null) syncedCart.current = snapshot;
        })
        .catch(() => undefined);
    }, 300);
    return () => clearTimeout(timer);
  }, [cart, customer]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      /* bộ nhớ trình duyệt đầy hoặc bị chặn */
    }
  }, [cart]);

  const stockFor = useCallback(
    (productId: string, size: string, colorName: string) => {
      const p = products.find((x) => x.id === productId);
      if (!p) return 0;
      return p.variants.find((v) => v.size === size && v.color === colorName)?.stock ?? 0;
    },
    [products]
  );

  const searchRef = useRef(searchQuery);
  searchRef.current = searchQuery;

  const navigate = useCallback(
    (nextView: NavView, query?: Record<string, string>) => {
      const keyword = searchRef.current.trim();
      const params = new URLSearchParams(query || (nextView === "products" && keyword ? { q: keyword } : {})).toString();
      routerNavigate(`${VIEW_PATHS[nextView]}${params ? `?${params}` : ""}`);
    },
    [routerNavigate]
  );

  const openProductPage = useCallback(
    (productId: string) => {
      setQuickViewProduct(null);
      routerNavigate(productPath(productId));
    },
    [routerNavigate]
  );

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  // Trang danh sách: từ khóa trên URL (?q=) và ô tìm kiếm luôn khớp nhau
  const urlKeyword = new URLSearchParams(location.search).get("q") || "";
  const syncedKeyword = useRef<string | null>(null);
  useEffect(() => {
    if (view !== "products") {
      syncedKeyword.current = null;
      return;
    }
    if (syncedKeyword.current !== urlKeyword) {
      syncedKeyword.current = urlKeyword;
      setSearchQuery(urlKeyword);
    }
  }, [view, urlKeyword]);
  useEffect(() => {
    if (view !== "products" || searchQuery.trim() === urlKeyword.trim()) return;
    const timer = setTimeout(() => {
      const params = new URLSearchParams(location.search);
      const keyword = searchQuery.trim();
      if (keyword) params.set("q", keyword);
      else params.delete("q");
      params.delete("page");
      syncedKeyword.current = keyword;
      routerNavigate({ search: params.toString() }, { replace: true });
    }, 300);
    return () => clearTimeout(timer);
  }, [view, searchQuery, urlKeyword, location.search, routerNavigate]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsCartDrawerOpen(false);
        setQuickViewProduct(null);
        setIsAuthModalOpen(false);
        setIsLookbookModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  /* ---------- Products (MySQL) ---------- */

  const addProduct = useCallback(
    async (p: NewProductInput) => {
      try {
        const created = await api.createProduct(p);
        setProducts((prev) => [created, ...prev]);
        showToast(`Đã lưu thiết kế "${created.name}" vào hệ thống!`, "success");
        return created;
      } catch (err) {
        showToast(errMsg(err), "error");
        return null;
      }
    },
    [showToast]
  );

  const addProducts = useCallback(
    async (items: NewProductInput[]) => {
      const { items: created } = await api.createProductsBulk(items);
      setProducts((prev) => [...created, ...prev]);
      showToast(`Đã nhập ${created.length} sản phẩm.`, "success");
      return created;
    },
    [showToast]
  );

  const addCategory = useCallback(
    async (name: string, group: "thoi-trang" | "phu-kien") => {
      try {
        const created = await api.addCategory(name, group);
        setCategories((prev) => [...prev, created]);
        showToast(`Đã thêm danh mục "${created.label}".`, "success");
        return created;
      } catch (err) {
        showToast(errMsg(err), "error");
        return null;
      }
    },
    [showToast]
  );

  const addCollection = useCallback(
    async (title: string, season: string) => {
      try {
        const created = await api.addCollection(title, season);
        setCollections((prev) => [...prev, created]);
        showToast(`Đã thêm bộ sưu tập "${created.title}".`, "success");
        return created;
      } catch (err) {
        showToast(errMsg(err), "error");
        return null;
      }
    },
    [showToast]
  );

  const updateProduct = useCallback(
    async (id: string, patch: Partial<Product>) => {
      try {
        const updated = await api.updateProduct(id, patch);
        setProducts((prev) => prev.map((item) => (item.id === id ? updated : item)));
        showToast("Đã cập nhật thông tin sản phẩm thành công.", "success");
      } catch (err) {
        showToast(errMsg(err), "error");
      }
    },
    [showToast]
  );

  const deleteProducts = useCallback(
    async (ids: string[]) => {
      try {
        const r = await api.deleteProducts(ids);
        setProducts((prev) =>
          prev
            .filter((item) => !r.deletedIds.includes(item.id))
            .map((item) => (r.hiddenIds.includes(item.id) ? { ...item, active: false } : item))
        );
        if (r.deleted) showToast(`Đã xóa ${r.deleted} sản phẩm khỏi danh sách.`, "success");
        if (r.hidden) {
          const names = products.filter((p) => r.hiddenIds.includes(p.id)).map((p) => p.name).join(", ");
          showToast(
            `Không thể xóa ${names || `${r.hidden} sản phẩm`} vì đã có khách mua. Sản phẩm đã được chuyển sang Tạm ẩn.`,
            "warning"
          );
        }
      } catch (err) {
        showToast(errMsg(err), "error");
      }
    },
    [showToast, products]
  );

  /* ---------- Cart (phía trình duyệt) ---------- */

  const addToCart = useCallback(
    (
      product: Product,
      options?: {
        size?: string;
        colorName?: string;
        colorHex?: string;
        quantity?: number;
        note?: string;
      }
    ) => {
      const size = options?.size || product.sizes[0] || "M";
      const defaultColor = product.colors[0] || {
        name: "Xanh Rêu Atelier",
        hex: "#2F5D50",
      };
      const colorName = options?.colorName || defaultColor.name;
      const colorHex = options?.colorHex || defaultColor.hex;
      const quantity = options?.quantity || 1;
      const key = `${product.id}-${size}-${colorName}`;
      const available = product.variants.find((v) => v.size === size && v.color === colorName)?.stock ?? 0;
      const inCart = cart.filter((i) => i.productId === product.id && i.size === size && i.colorName === colorName)
        .reduce((s, i) => s + i.quantity, 0);
      if (inCart + quantity > available) {
        showToast(
          available - inCart > 0
            ? `"${product.name}" (${size} / ${colorName}) chỉ còn ${available} sản phẩm.`
            : `"${product.name}" (${size} / ${colorName}) đã hết hàng hoặc đã đủ số lượng trong giỏ.`,
          "warning"
        );
        return;
      }

      setCart((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) =>
            i.key === key ? { ...i, quantity: i.quantity + quantity } : i
          );
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            sku: product.sku,
            name: product.name,
            subtitle: `${product.material} • ${product.brand}`,
            image: product.image,
            size,
            colorName,
            colorHex,
            price: product.price,
            quantity,
            note: options?.note,
          },
        ];
      });

      showToast(
        `Đã thêm "${product.name}" (Size ${size}) vào giỏ hàng!`,
        "success"
      );
    },
    [cart, showToast]
  );

  const addLookSetToCart = useCallback(
    (
      lookSetId: string,
      setName: string,
      items: Array<{ productId: string; name: string; price: number; image: string; size: string }>,
      discountedTotal: number
    ) => {
      const lines: CartItem[] = [];
      for (const it of items) {
        const p = products.find((x) => x.id === it.productId);
        const variant = p?.variants.find((v) => v.size === it.size && v.stock > 0);
        if (!p || !variant) {
          showToast(`"${it.name}" đã hết size ${it.size}. Vui lòng chọn size khác.`, "warning");
          return;
        }
        lines.push({
          key: `${p.id}-${it.size}-${variant.color}-${lookSetId}`,
          productId: p.id,
          sku: p.sku,
          name: p.name,
          subtitle: `Trọn bộ ${setName} (-10%)`,
          image: p.image,
          size: it.size,
          colorName: variant.color,
          colorHex: p.colors.find((c) => c.name === variant.color)?.hex || "#2F5D50",
          price: Math.round(p.price * 0.9),
          quantity: 1,
          lookSetId,
        });
      }
      setCart((prev) => {
        const next = [...prev];
        for (const line of lines) {
          const idx = next.findIndex((c) => c.key === line.key);
          if (idx >= 0) next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
          else next.push(line);
        }
        return next;
      });
      showToast(
        `Đã thêm trọn bộ "${setName}" (${formatVND(discountedTotal)}) vào giỏ hàng!`,
        "success"
      );
    },
    [products, showToast]
  );

  const updateCartQty = useCallback(
    (key: string, delta: number) => {
      const item = cart.find((i) => i.key === key);
      if (!item) return;
      if (delta > 0) {
        const inCart = cart
          .filter((i) => i.productId === item.productId && i.size === item.size && i.colorName === item.colorName)
          .reduce((s, i) => s + i.quantity, 0);
        const available = stockFor(item.productId, item.size, item.colorName);
        if (inCart + delta > available) {
          showToast(`"${item.name}" (${item.size}) chỉ còn ${available} sản phẩm trong kho.`, "warning");
          return;
        }
      }
      setCart((prev) =>
        prev
          .map((i) => (i.key === key ? { ...i, quantity: Math.max(0, i.quantity + delta) } : i))
          .filter((i) => i.quantity > 0)
      );
    },
    [cart, showToast, stockFor]
  );

  const removeCartItem = useCallback(
    (key: string) => {
      setCart((prev) => prev.filter((item) => item.key !== key));
      showToast("Đã xóa sản phẩm khỏi giỏ hàng.", "info");
    },
    [showToast]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    showToast("Đã làm trống toàn bộ giỏ hàng.", "info");
  }, [showToast]);

  const applyCouponCode = useCallback(
    (code: string) => {
      const normalized = code.trim().toUpperCase();
      const found = coupons.find((c) => c.code.toUpperCase() === normalized);
      if (!found) {
        showToast("Mã giảm giá không hợp lệ, đã hết hạn hoặc hết lượt sử dụng.", "error");
        return false;
      }
      const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
      if (subtotal < found.minOrder) {
        showToast(
          `Mã ${found.code} áp dụng cho đơn từ ${formatVND(found.minOrder)}.`,
          "warning"
        );
        return false;
      }
      setChosenCoupon(found.code);
      setCouponMode("manual");
      showToast(
        `Đã áp dụng thành công mã ưu đãi ${found.code} (-${couponText(found)})`,
        "success"
      );
      return true;
    },
    [cart, coupons, showToast]
  );

  const removeCouponCode = useCallback(() => {
    setChosenCoupon(null);
    setCouponMode("off");
    showToast("Đã gỡ mã giảm giá.", "info");
  }, [showToast]);

  const toggleWishlist = useCallback(
    (productId: string) => {
      const exists = wishlist.includes(productId);
      const next = exists ? wishlist.filter((id) => id !== productId) : [...wishlist, productId];
      setWishlist(next);
      showToast(
        exists ? "Đã bỏ khỏi danh sách yêu thích." : "Đã lưu thiết kế vào mục Yêu thích.",
        exists ? "info" : "success"
      );
      // Khách đã đăng nhập: lưu vào bảng yeu_thich
      if (customer?.id) {
        (exists
          ? api.removeFavorite(productId)
          : api.addFavorite(productId)
        ).catch((err) => showToast(errMsg(err), "error"));
      } else {
        saveGuestWishlist(next);
      }
    },
    [customer, wishlist, showToast]
  );

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  let bestCoupon: Coupon | null = null;
  let bestDiscount = 0;
  for (const c of coupons) {
    const d = couponDiscountOf(c, cartSubtotal);
    if (d > bestDiscount) {
      bestCoupon = c;
      bestDiscount = d;
    }
  }
  const manualCoupon =
    couponMode === "manual" ? coupons.find((c) => c.code === chosenCoupon) || null : null;
  // Mã khách nhập không còn đủ điều kiện (giỏ thay đổi) -> quay về mã tốt nhất
  const activeCoupon =
    couponMode === "off"
      ? null
      : manualCoupon && couponDiscountOf(manualCoupon, cartSubtotal) > 0
        ? manualCoupon
        : bestCoupon;
  const appliedCoupon = activeCoupon?.code ?? null;
  const couponAuto = !!activeCoupon && activeCoupon !== manualCoupon;
  const couponLabel = activeCoupon ? couponText(activeCoupon) : "";
  const couponDiscount = activeCoupon ? couponDiscountOf(activeCoupon, cartSubtotal) : 0;

  /* ---------- Orders (MySQL) ---------- */

  const placeOrder = useCallback(
    async (input: {
      customerName: string;
      customerPhone: string;
      customerEmail: string;
      shippingAddress: string;
      city: string;
      note?: string;
      paymentMethod: PaymentMethod;
    }) => {
      try {
        const { order, products: freshProducts } = await api.createOrder({
          ...input,
          coupon: couponDiscount > 0 ? appliedCoupon : null,
          items: cart.map((c) => ({
            productId: c.productId,
            size: c.size,
            colorName: c.colorName,
            quantity: c.quantity,
            lookSetId: c.lookSetId,
          })),
        });
        if (currentAdmin) setOrders((prev) => [order, ...prev]);
        if (customer) {
          setCustomerOrders((prev) => [order, ...prev]);
          api.me().then(({ customer: c }) => c && setCustomer(c.profile)).catch(() => undefined);
        }
        setProducts(freshProducts);
        setCart([]);
        setChosenCoupon(null);
        setCouponMode("auto");
        showToast(`Đặt hàng ${order.id} thành công!`, "success");
        return { order };
      } catch (err) {
        showToast(errMsg(err), "error");
        return null;
      }
    },
    [appliedCoupon, cart, couponDiscount, customer, currentAdmin, showToast]
  );

  const cancelMyOrder = useCallback(
    async (orderId: string) => {
      try {
        const { order, products: fresh } = await api.cancelMyOrder(orderId);
        setCustomerOrders((prev) => prev.map((o) => (o.id === orderId ? order : o)));
        setProducts(fresh);
        showToast(`Đã hủy đơn ${orderId}.`, "success");
      } catch (err) {
        showToast(errMsg(err), "error");
      }
    },
    [showToast]
  );

  const setProductInList = useCallback((p: Product) => {
    setProducts((prev) => prev.map((x) => (x.id === p.id ? p : x)));
  }, []);

  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      try {
        const updated = await api.updateOrderStatus(orderId, status);
        setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
        showToast(`Đã cập nhật trạng thái đơn ${orderId}: ${status}`, "success");
        if (status === "Đã hủy" || status === "Hoàn thành") {
          api.bootstrap().then((d) => setProducts(d.products)).catch(() => undefined);
        }
        return updated;
      } catch (err) {
        showToast(errMsg(err), "error");
        return null;
      }
    },
    [showToast]
  );

  const confirmOrderPayment = useCallback(
    async (orderId: string) => {
      try {
        const updated = await api.confirmPayment(orderId);
        setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
        showToast(`Đã xác nhận nhận tiền cho đơn ${orderId}.`, "success");
        return updated;
      } catch (err) {
        showToast(errMsg(err), "error");
        return null;
      }
    },
    [showToast]
  );

  /* ---------- Customer (phía trình duyệt) ---------- */

  /** Gộp giỏ vãng lai vào giỏ đã lưu của thành viên. */
  const mergeGuestCart = useCallback(
    async (guestCart: CartItem[]) => {
      try {
        adoptCart(await api.mergeCart(guestCart));
      } catch {
        showToast("Chưa đồng bộ được giỏ hàng với tài khoản.", "warning");
      }
    },
    [showToast]
  );

  const loginCustomer = useCallback(
    async (email: string, password: string) => {
      try {
        const { profile, wishlist: favs } = await api.loginCustomer(email, password);
        await mergeGuestCart(cart);
        setCustomer(profile);
        setWishlist(await mergeGuestWishlist(favs));
        api.myOrders().then(setCustomerOrders).catch(() => undefined);
        setIsAuthModalOpen(false);
        showToast(`Chào mừng ${profile.name} quay lại K&M Fashion!`, "success");
        return true;
      } catch (err) {
        showToast(errMsg(err), "error");
        return false;
      }
    },
    [cart, mergeGuestCart, showToast]
  );

  const registerCustomer = useCallback(
    async (input: { name: string; email: string; phone: string; password: string }) => {
      try {
        const { profile } = await api.registerCustomer(input);
        await mergeGuestCart(cart);
        setCustomer(profile);
        setWishlist(await mergeGuestWishlist([]));
        setCustomerOrders([]);
        setIsAuthModalOpen(false);
        showToast(`Chào mừng ${profile.name} đến với K&M Fashion!`, "success");
        return true;
      } catch (err) {
        showToast(errMsg(err), "error");
        return false;
      }
    },
    [cart, mergeGuestCart, showToast]
  );

  const logoutCustomer = useCallback(() => {
    api.logoutCustomer().catch(() => undefined);
    syncedCart.current = null;
    setCart([]);
    setCustomer(null);
    setWishlist([]);
    setCustomerOrders([]);
    showToast("Quý khách đã đăng xuất khỏi tài khoản thành viên.", "info");
  }, [showToast]);

  const updateCustomerMeasurements = useCallback(
    async (measurements: CustomerProfile["measurements"]) => {
      try {
        const num = (v: string) => (v.match(/\d+/) || [""])[0];
        const { profile } = await api.saveMeasurements({
          height: num(measurements.height),
          weight: num(measurements.weight),
          bust: num(measurements.bust),
          waist: num(measurements.waist),
          hip: num(measurements.hip),
        });
        setCustomer(profile);
        showToast("Đã lưu số đo cá nhân.", "success");
      } catch (err) {
        showToast(errMsg(err), "error");
      }
    },
    [showToast]
  );

  /* ---------- Admins (MySQL) ---------- */

  const replaceAdmin = (updated: AdminUser) => {
    setAdmins((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    setCurrentAdmin((prev) => (prev && prev.id === updated.id ? updated : prev));
  };

  const loginAdmin = useCallback(
    async (email: string, password: string) => {
      try {
        const admin = await api.loginAdmin(email, password);
        setCurrentAdmin(admin);
        await reloadData();
        navigate("admin-dashboard");
        showToast(`Đăng nhập thành công vào K&M Admin Portal (${admin.name})!`, "success");
        return true;
      } catch (err) {
        showToast(errMsg(err), "error");
        return false;
      }
    },
    [navigate, reloadData, showToast]
  );

  const logoutAdmin = useCallback(() => {
    api.logoutAdmin().catch(() => undefined);
    setCurrentAdmin(null);
    setOrders([]);
    setAdmins([]);
    navigate("admin-login");
    showToast("Đã đăng xuất khỏi K&M Admin Portal.", "info");
  }, [navigate, showToast]);

  const updateCurrentAdminProfile = useCallback(
    async (patch: Partial<AdminUser>) => {
      if (!currentAdmin) return;
      try {
        replaceAdmin(await api.updateAdmin(currentAdmin.id, patch));
        showToast("Đã lưu thông tin hồ sơ quản trị thành công!", "success");
      } catch (err) {
        showToast(errMsg(err), "error");
      }
    },
    [currentAdmin, showToast]
  );

  const changeAdminPassword = useCallback(
    async (oldPassword: string, newPassword: string) => {
      try {
        await api.changeAdminPassword(oldPassword, newPassword);
        showToast("Đã đổi mật khẩu quản trị.", "success");
        return true;
      } catch (err) {
        showToast(errMsg(err), "error");
        return false;
      }
    },
    [showToast]
  );

  const addAdminUser = useCallback(
    async (input: { name: string; email: string; phone: string; roleLabel: string; branch: string }) => {
      try {
        const { admin: created, emailSent, inviteUrl } = await api.createAdmin({
          name: input.name,
          email: input.email,
          phone: input.phone,
          roleTitle: input.roleLabel,
          roleBadge: input.roleLabel.split("(")[0].trim(),
          branch: input.branch,
          avatar: "",
        });
        setAdmins((prev) => [...prev, created]);
        showToast(
          emailSent
            ? `Đã gửi thư mời kích hoạt tài khoản quản trị cho ${input.name}!`
            : `Đã tạo tài khoản cho ${input.name}. Chưa gửi được email, hãy gửi liên kết kích hoạt thủ công.`,
          emailSent ? "success" : "warning"
        );
        return { inviteUrl };
      } catch (err) {
        showToast(errMsg(err), "error");
        return null;
      }
    },
    [admins, showToast]
  );

  const approveAdminRequest = useCallback(
    async (id: number, name: string) => {
      try {
        const { admin: created, emailSent } = await api.approveAdminRequest(id);
        setAdmins((prev) => [...prev, created]);
        showToast(
          emailSent
            ? `Đã duyệt và tạo tài khoản cho ${name}. Đã gửi email thông báo.`
            : `Đã duyệt và tạo tài khoản cho ${name}. Chưa gửi được email, hãy báo cho người này.`,
          emailSent ? "success" : "warning"
        );
        return true;
      } catch (err) {
        showToast(errMsg(err), "error");
        return false;
      }
    },
    [showToast]
  );

  const toggleAdminActive = useCallback(
    async (id: string) => {
      const target = admins.find((a) => a.id === id);
      if (!target) return;
      try {
        replaceAdmin(await api.updateAdmin(id, { active: !target.active }));
        showToast("Đã cập nhật trạng thái hoạt động quản trị viên.", "info");
      } catch (err) {
        showToast(errMsg(err), "error");
      }
    },
    [admins, showToast]
  );

  const deleteAdminUser = useCallback(
    async (id: string) => {
      try {
        await api.deleteAdmin(id);
        setAdmins((prev) => prev.filter((a) => a.id !== id));
        showToast("Đã thu hồi và xóa tài khoản quản trị.", "success");
      } catch (err) {
        showToast(errMsg(err), "error");
      }
    },
    [showToast]
  );

  const openStylist = useCallback((initialPrompt?: string) => {
    if (initialPrompt) {
      setStylistPendingPrompt(initialPrompt);
    }
    setIsStylistOpen(true);
  }, []);

  return (
    <StoreContext.Provider
      value={{
        view,
        routeProductId,
        navigate,
        openProductPage,
        authLoading,
        searchQuery,
        setSearchQuery,
        dataLoading,
        dataError,
        reloadData,
        heroSlides,
        collections,
        lookSets,
        revenueMonths,
        categories,
        addCategory,
        addCollection,
        products,
        addProduct,
        addProducts,
        updateProduct,
        deleteProducts,
        cart,
        addToCart,
        addLookSetToCart,
        stockFor,
        updateCartQty,
        removeCartItem,
        clearCart,
        cartCount,
        cartSubtotal,
        appliedCoupon,
        couponAuto,
        coupons,
        couponLabel,
        couponDiscount,
        applyCouponCode,
        removeCouponCode,
        wishlist,
        toggleWishlist,
        orders,
        customerOrders,
        cancelMyOrder,
        setProductInList,
        placeOrder,
        updateOrderStatus,
        confirmOrderPayment,
        customer,
        loginCustomer,
        registerCustomer,
        logoutCustomer,
        updateCustomerMeasurements,
        admins,
        currentAdmin,
        loginAdmin,
        logoutAdmin,
        updateCurrentAdminProfile,
        changeAdminPassword,
        addAdminUser,
        approveAdminRequest,
        toggleAdminActive,
        deleteAdminUser,
        isCartDrawerOpen,
        openCartDrawer: () => setIsCartDrawerOpen(true),
        closeCartDrawer: () => setIsCartDrawerOpen(false),
        quickViewProduct,
        openQuickView: (p) => setQuickViewProduct(p),
        closeQuickView: () => setQuickViewProduct(null),
        isAuthModalOpen,
        openAuthModal: () => setIsAuthModalOpen(true),
        closeAuthModal: () => setIsAuthModalOpen(false),
        isLookbookModalOpen,
        openLookbookModal: () => setIsLookbookModalOpen(true),
        closeLookbookModal: () => setIsLookbookModalOpen(false),
        isStylistOpen,
        openStylist,
        closeStylist: () => setIsStylistOpen(false),
        stylistPendingPrompt,
        clearStylistPendingPrompt: () => setStylistPendingPrompt(null),
        toasts,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
