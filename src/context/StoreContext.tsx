import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  AdminUser,
  AppView,
  CartItem,
  CustomerProfile,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ToastNotification,
} from "../types";
import {
  formatVND,
  INITIAL_ADMINS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
} from "../data/mockData";

interface StoreContextValue {
  view: AppView;
  navigate: (view: AppView) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;

  products: Product[];
  addProduct: (p: Omit<Product, "id" | "soldCount" | "rating" | "reviewCount" | "createdAt">) => Product;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProducts: (ids: string[]) => void;

  cart: CartItem[];
  addToCart: (
    product: Product,
    options?: { size?: string; colorName?: string; colorHex?: string; quantity?: number; note?: string }
  ) => void;
  addLookSetToCart: (
    setName: string,
    items: Array<{ productId: string; name: string; price: number; image: string }>,
    discountedTotal: number
  ) => void;
  updateCartQty: (key: string, delta: number) => void;
  removeCartItem: (key: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  appliedCoupon: string | null;
  applyCouponCode: (code: string) => boolean;
  removeCouponCode: () => void;

  wishlist: string[];
  toggleWishlist: (productId: string) => void;

  orders: Order[];
  placeOrder: (input: {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    shippingAddress: string;
    city: string;
    note?: string;
    paymentMethod: PaymentMethod;
  }) => Order;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;

  customer: CustomerProfile | null;
  loginCustomer: (email: string, name?: string) => void;
  logoutCustomer: () => void;
  updateCustomerMeasurements: (m: CustomerProfile["measurements"]) => void;

  admins: AdminUser[];
  currentAdmin: AdminUser | null;
  loginAdmin: (email: string) => void;
  logoutAdmin: () => void;
  updateCurrentAdminProfile: (patch: Partial<AdminUser>) => void;
  addAdminUser: (input: {
    name: string;
    email: string;
    roleLabel: string;
    branch: string;
  }) => void;
  toggleAdminActive: (id: string) => void;
  deleteAdminUser: (id: string) => void;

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

const DEFAULT_CART: CartItem[] = [
  {
    key: "P01-L-Xanh rêu",
    productId: "P01",
    sku: "P01",
    name: "Áo Blazer Linen Form Rộng Xanh Rêu",
    subtitle: "Atelier Collection • Có sẵn vải",
    image: INITIAL_PRODUCTS[0].image,
    size: "L",
    colorName: "Xanh rêu",
    colorHex: "#154539",
    price: 1250000,
    quantity: 1,
  },
  {
    key: "P02-M-Màu Trầm",
    productId: "P02",
    sku: "D04",
    name: "Đầm Lụa Midi Cổ Yếm",
    subtitle: "Tơ Tằm Thiên Nhiên • K&M Fashion",
    image: INITIAL_PRODUCTS[1].image,
    size: "M",
    colorName: "Màu Trầm",
    colorHex: "#755940",
    price: 1890000,
    quantity: 1,
  },
  {
    key: "P04-Standard-Nâu Tây",
    productId: "P04",
    sku: "B09",
    name: "Túi Xách Da Bò Classic",
    subtitle: "Phụ Kiện Da Thuộc • Bảo hành 24 tháng",
    image: INITIAL_PRODUCTS[3].image,
    size: "Standard",
    colorName: "Nâu Tây",
    colorHex: "#755940",
    price: 2450000,
    quantity: 1,
  },
];

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [view, setView] = useState<AppView>("home");
  const [searchQuery, setSearchQuery] = useState("");
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [cart, setCart] = useState<CartItem[]>(DEFAULT_CART);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>("MINH10");
  const [wishlist, setWishlist] = useState<string[]>(["P02"]);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);

  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [admins, setAdmins] = useState<AdminUser[]>(INITIAL_ADMINS);
  const [currentAdmin, setCurrentAdmin] = useState<AdminUser | null>(
    INITIAL_ADMINS[0]
  );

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

  const navigate = useCallback((nextView: AppView) => {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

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

  const addProduct = useCallback(
    (
      p: Omit<
        Product,
        "id" | "soldCount" | "rating" | "reviewCount" | "createdAt"
      >
    ) => {
      const newProduct: Product = {
        ...p,
        id: `P${String(products.length + 1).padStart(2, "0")}-${Date.now()
          .toString()
          .slice(-3)}`,
        soldCount: 0,
        rating: 5.0,
        reviewCount: 1,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setProducts((prev) => [newProduct, ...prev]);
      showToast(`Đã lưu thiết kế "${newProduct.name}" vào hệ thống!`, "success");
      return newProduct;
    },
    [products.length, showToast]
  );

  const updateProduct = useCallback(
    (id: string, patch: Partial<Product>) => {
      setProducts((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
      );
      showToast("Đã cập nhật thông tin sản phẩm thành công.", "success");
    },
    [showToast]
  );

  const deleteProducts = useCallback(
    (ids: string[]) => {
      setProducts((prev) => prev.filter((item) => !ids.includes(item.id)));
      showToast(`Đã xóa ${ids.length} sản phẩm khỏi danh sách.`, "success");
    },
    [showToast]
  );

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
    [showToast]
  );

  const addLookSetToCart = useCallback(
    (
      setName: string,
      items: Array<{ productId: string; name: string; price: number; image: string }>,
      discountedTotal: number
    ) => {
      setCart((prev) => {
        const next = [...prev];
        items.forEach((it) => {
          const matched = products.find((p) => p.id === it.productId);
          const discountedUnitPrice = Math.round(it.price * 0.9);
          const key = `${it.productId}-M-Lookbook`;
          const idx = next.findIndex((c) => c.key === key);
          if (idx >= 0) {
            next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
          } else {
            next.push({
              key,
              productId: it.productId,
              sku: matched?.sku || it.productId,
              name: it.name,
              subtitle: `Trọn bộ ${setName} (-10%)`,
              image: it.image,
              size: "M",
              colorName: "Theo Lookbook",
              colorHex: "#2F5D50",
              price: discountedUnitPrice,
              quantity: 1,
            });
          }
        });
        return next;
      });
      showToast(
        `Đã thêm trọn bộ "${setName}" (${formatVND(discountedTotal)}) vào giỏ hàng!`,
        "success"
      );
    },
    [products, showToast]
  );

  const updateCartQty = useCallback((key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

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
      if (normalized === "MINH10" || normalized === "KM10") {
        setAppliedCoupon(normalized);
        showToast(
          `Đã áp dụng thành công mã ưu đãi ${normalized} (-10%)`,
          "success"
        );
        return true;
      }
      showToast(
        "Mã giảm giá không hợp lệ hoặc đã hết lượt sử dụng. Thử mã MINH10.",
        "error"
      );
      return false;
    },
    [showToast]
  );

  const removeCouponCode = useCallback(() => {
    setAppliedCoupon(null);
    showToast("Đã gỡ mã giảm giá.", "info");
  }, [showToast]);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        if (exists) {
          showToast("Đã bỏ khỏi danh sách yêu thích.", "info");
          return prev.filter((id) => id !== productId);
        }
        showToast("Đã lưu thiết kế vào mục Yêu thích.", "success");
        return [...prev, productId];
      });
    },
    [showToast]
  );

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const placeOrder = useCallback(
    (input: {
      customerName: string;
      customerPhone: string;
      customerEmail: string;
      shippingAddress: string;
      city: string;
      note?: string;
      paymentMethod: PaymentMethod;
    }) => {
      const paymentNames: Record<PaymentMethod, string> = {
        cod: "COD",
        vietqr: "VietQR",
        card: "Thẻ Quốc Tế",
        ewallet: "Ví điện tử",
      };
      const shippingFee = cartSubtotal >= 1_000_000 || cartSubtotal === 0 ? 0 : 45_000;
      const discount = appliedCoupon ? Math.round(cartSubtotal * 0.1) : 0;
      const total = Math.max(0, cartSubtotal + shippingFee - discount);
      const parts = input.customerName.trim().split(/\s+/);
      const initials =
        parts.length >= 2
          ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
          : input.customerName.slice(0, 2).toUpperCase();

      const now = new Date();
      const dd = String(now.getDate()).padStart(2, "0");
      const mm = String(now.getMonth() + 1).padStart(2, "0");
      const hh = String(now.getHours()).padStart(2, "0");
      const min = String(now.getMinutes()).padStart(2, "0");

      const newOrder: Order = {
        id: `#ORD-${8922 + orders.length}`,
        customerName: input.customerName,
        customerInitials: initials,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail,
        shippingAddress: input.shippingAddress,
        city: input.city,
        note: input.note,
        date: `${dd}/${mm} ${hh}:${min}`,
        paymentMethod: input.paymentMethod,
        paymentLabel: paymentNames[input.paymentMethod],
        subtotal: cartSubtotal,
        discount,
        shippingFee,
        total,
        status: "Chờ xác nhận",
        items: cart.map((c) => ({
          productId: c.productId,
          name: c.name,
          sku: c.sku,
          size: c.size,
          colorName: c.colorName,
          quantity: c.quantity,
          price: c.price,
          image: c.image,
        })),
      };

      setOrders((prev) => [newOrder, ...prev]);
      setCart([]);
      setAppliedCoupon(null);
      showToast(`Đặt hàng ${newOrder.id} thành công!`, "success");
      return newOrder;
    },
    [appliedCoupon, cart, cartSubtotal, orders.length, showToast]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
      showToast(`Đã cập nhật trạng thái đơn ${orderId}: ${status}`, "success");
    },
    [showToast]
  );

  const loginCustomer = useCallback(
    (email: string, name?: string) => {
      const displayName =
        name ||
        email
          .split("@")[0]
          .replace(/[._]/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase());
      setCustomer({
        name: displayName,
        email,
        phone: "0908 123 456",
        tier: "Atelier Gold Member",
        points: 1280,
        measurements: {
          height: "164 cm",
          weight: "53 kg",
          bust: "86 cm",
          waist: "66 cm",
          hip: "92 cm",
        },
      });
      setIsAuthModalOpen(false);
      showToast(`Chào mừng ${displayName} quay lại K&M Fashion!`, "success");
    },
    [showToast]
  );

  const logoutCustomer = useCallback(() => {
    setCustomer(null);
    showToast("Quý khách đã đăng xuất khỏi tài khoản thành viên.", "info");
  }, [showToast]);

  const updateCustomerMeasurements = useCallback(
    (measurements: CustomerProfile["measurements"]) => {
      setCustomer((prev) => (prev ? { ...prev, measurements } : prev));
      showToast("Đã cập nhật số đo may đo cá nhân.", "success");
    },
    [showToast]
  );

  const loginAdmin = useCallback(
    (email: string) => {
      const found =
        admins.find((a) => a.email.toLowerCase() === email.toLowerCase()) ||
        admins[0];
      setCurrentAdmin(found);
      setView("admin-dashboard");
      showToast(
        `Đăng nhập thành công vào K&M Admin Portal (${found.name})!`,
        "success"
      );
    },
    [admins, showToast]
  );

  const logoutAdmin = useCallback(() => {
    setCurrentAdmin(null);
    setView("admin-login");
    showToast("Đã đăng xuất khỏi K&M Admin Portal.", "info");
  }, [showToast]);

  const updateCurrentAdminProfile = useCallback(
    (patch: Partial<AdminUser>) => {
      if (!currentAdmin) return;
      const updated = { ...currentAdmin, ...patch };
      setCurrentAdmin(updated);
      setAdmins((prev) =>
        prev.map((a) => (a.id === updated.id ? updated : a))
      );
      showToast("Đã lưu thông tin hồ sơ quản trị thành công!", "success");
    },
    [currentAdmin, showToast]
  );

  const addAdminUser = useCallback(
    (input: { name: string; email: string; roleLabel: string; branch: string }) => {
      const newAdmin: AdminUser = {
        id: `adm-${Date.now()}`,
        uuid: `ADM-${Math.floor(7720 + Math.random() * 200)}`,
        name: input.name,
        email: input.email,
        phone: "0909 000 111",
        roleTitle: input.roleLabel,
        roleBadge: input.roleLabel.split("(")[0].trim(),
        roleKey: "stylist",
        branch: input.branch,
        joinedAt: new Date().toLocaleDateString("vi-VN"),
        lastLogin: "Vừa kích hoạt",
        ipAddress: "118.69.182.22",
        avatar: INITIAL_ADMINS[1].avatar,
        active: true,
        online: false,
      };
      setAdmins((prev) => [...prev, newAdmin]);
      showToast(
        `Đã gửi thư mời kích hoạt tài khoản quản trị cho ${input.name}!`,
        "success"
      );
    },
    [showToast]
  );

  const toggleAdminActive = useCallback(
    (id: string) => {
      setAdmins((prev) =>
        prev.map((a) => (a.id === id ? { ...a, active: !a.active } : a))
      );
      showToast("Đã cập nhật trạng thái hoạt động quản trị viên.", "info");
    },
    [showToast]
  );

  const deleteAdminUser = useCallback(
    (id: string) => {
      setAdmins((prev) => prev.filter((a) => a.id !== id));
      showToast("Đã thu hồi và xóa tài khoản quản trị.", "success");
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
        navigate,
        searchQuery,
        setSearchQuery,
        products,
        addProduct,
        updateProduct,
        deleteProducts,
        cart,
        addToCart,
        addLookSetToCart,
        updateCartQty,
        removeCartItem,
        clearCart,
        cartCount,
        cartSubtotal,
        appliedCoupon,
        applyCouponCode,
        removeCouponCode,
        wishlist,
        toggleWishlist,
        orders,
        placeOrder,
        updateOrderStatus,
        customer,
        loginCustomer,
        logoutCustomer,
        updateCustomerMeasurements,
        admins,
        currentAdmin,
        loginAdmin,
        logoutAdmin,
        updateCurrentAdminProfile,
        addAdminUser,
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
