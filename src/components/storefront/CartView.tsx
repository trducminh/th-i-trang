import React, { useEffect, useState } from "react";
import { useStore } from "../../context/StoreContext";
import { formatVND } from "../../utils/format";
import { Order, PaymentMethod } from "../../types";
import { SafeImage } from "../common/SafeImage";
import { api } from "../../api";

const VIETQR_BANK = import.meta.env.VITE_VIETQR_BANK || "VCB";
const VIETQR_ACCOUNT = import.meta.env.VITE_VIETQR_ACCOUNT || "0071001288999";
const VIETQR_NAME = import.meta.env.VITE_VIETQR_NAME || "K&M FASHION";
const vietQrUrl = (amount: number, info: string) =>
  `https://img.vietqr.io/image/${VIETQR_BANK}-${VIETQR_ACCOUNT}-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(info)}&accountName=${encodeURIComponent(VIETQR_NAME)}`;

export const CartView: React.FC = () => {
  const {
    cart,
    cartCount,
    cartSubtotal,
    updateCartQty,
    removeCartItem,
    clearCart,
    appliedCoupon,
    couponLabel,
    couponDiscount,
    applyCouponCode,
    removeCouponCode,
    placeOrder,
    customer,
    navigate,
    openStylist,
    openAuthModal,
    products,
    openQuickView,
    showToast,
  } = useStore();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [couponInput, setCouponInput] = useState(appliedCoupon || "");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("vietqr");
  const [activePopconfirmKey, setActivePopconfirmKey] = useState<string | null>(null);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [payToken, setPayToken] = useState<string | undefined>();
  const [payState, setPayState] = useState<"idle" | "sending" | "failed">("idle");

  // Step 2 Shipping form state
  const [fullName, setFullName] = useState(customer?.name || "");
  const [phone, setPhone] = useState(customer?.phone || "");
  const [email, setEmail] = useState(customer?.email || "");
  const [city, setCity] = useState("TP. Hồ Chí Minh");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (customer) {
      setFullName(customer.name);
      setPhone(customer.phone);
      setEmail(customer.email);
    }
  }, [customer]);

  const shippingFee = cartSubtotal >= 1_000_000 || cartSubtotal === 0 ? 0 : 45_000;
  const discountAmount = couponDiscount;
  const grandTotal = Math.max(0, cartSubtotal + shippingFee - discountAmount);

  const handleApplyCoupon = () => {
    applyCouponCode(couponInput);
  };

  const handleProceedToStep2 = () => {
    if (cart.length === 0) return;
    if (!customer) {
      showToast("Vui lòng đăng nhập để đặt hàng.", "info");
      openAuthModal();
      return;
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!fullName.trim()) errs.fullName = "Vui lòng nhập họ tên người nhận.";
    if (!/^(0|\+84)\d{9,10}$/.test(phone.replace(/[\s.-]/g, ""))) {
      errs.phone = "Vui lòng nhập số điện thoại hợp lệ (VD: 0908 123 456).";
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      errs.email = "Email không hợp lệ.";
    }
    if (!address.trim()) errs.address = "Vui lòng nhập địa chỉ giao hàng chi tiết.";

    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    setFormErrors({});
    const result = await placeOrder({
      customerName: fullName.trim(),
      customerPhone: phone.trim(),
      customerEmail: email.trim(),
      shippingAddress: address.trim(),
      city,
      note: note.trim(),
      paymentMethod,
    });
    if (!result) return;
    setCompletedOrder(result.order);
    setPayToken(result.payToken);
    setPayState("idle");
    setStep(3);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const simulatePayment = async (success: boolean) => {
    if (!payToken) return;
    setPayState("sending");
    try {
      const { paid, order } = await api.simulatePayment(payToken, success);
      setCompletedOrder(order);
      setPayState(paid ? "idle" : "failed");
      if (paid) setPayToken(undefined);
    } catch (err) {
      setPayState("idle");
      showToast(err instanceof Error ? err.message : "Không thanh toán được.", "error");
    }
  };

  const paymentLabels: Record<PaymentMethod, string> = {
    cod: "Thanh toán khi nhận hàng (COD)",
    vietqr: "Chuyển khoản VietQR / Napas",
    card: "Thẻ quốc tế (Visa / Mastercard)",
    ewallet: "Ví điện tử (MoMo / ZaloPay)",
  };

  return (
    <div className="flex flex-col w-full">
      {/* Micro Breadcrumb & Stage Indicator */}
      <section className="w-full bg-surface-container-low/70 py-space-sm px-margin-mobile md:px-margin lg:px-margin-desktop border-b border-outline-variant/20">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-space-xs">
          <nav className="flex items-center gap-space-xs font-body-sm text-body-sm text-on-surface-variant">
            <button
              type="button"
              onClick={() => navigate("home")}
              className="hover:text-primary transition-colors flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">home</span>
              Trang chủ
            </button>
            <span className="material-symbols-outlined text-outline text-[14px]">chevron_right</span>
            <span className="text-on-surface font-medium">Giỏ hàng của bạn</span>
            <span className="bg-primary-fixed text-on-primary-fixed-variant px-space-xs py-0.5 rounded text-caption font-label-sm font-semibold tracking-wide ml-1">
              {cartCount} sản phẩm
            </span>
          </nav>

          {/* 3-Step Indicator */}
          <div className="hidden sm:flex items-center gap-space-md font-caption text-caption uppercase tracking-wider">
            <button
              type="button"
              onClick={() => step === 2 && setStep(1)}
              className={`flex items-center gap-1 ${
                step === 1
                  ? "text-primary font-bold"
                  : step > 1
                  ? "text-primary/80 hover:text-primary"
                  : "text-on-surface-variant/60"
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                  step >= 1
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container-highest text-on-surface-variant"
                }`}
              >
                {step > 1 ? "✓" : "1"}
              </span>
              01. Giỏ hàng
            </button>
            <span className="w-6 h-[1px] bg-outline-variant" />
            <span
              className={`flex items-center gap-1 ${
                step === 2
                  ? "text-primary font-bold"
                  : step > 2
                  ? "text-primary/80"
                  : "text-on-surface-variant/60"
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                  step >= 2
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container-highest text-on-surface-variant"
                }`}
              >
                {step > 2 ? "✓" : "2"}
              </span>
              02. Thông tin giao hàng
            </span>
            <span className="w-6 h-[1px] bg-outline-variant" />
            <span
              className={`flex items-center gap-1 ${
                step === 3 ? "text-primary font-bold" : "text-on-surface-variant/60"
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                  step === 3
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container-highest text-on-surface-variant"
                }`}
              >
                3
              </span>
              03. Hoàn tất
            </span>
          </div>
        </div>
      </section>

      {/* Main Container */}
      <div className="max-w-[1440px] mx-auto w-full px-margin-mobile md:px-margin lg:px-margin-desktop py-space-lg lg:py-space-xl">
        {/* STEP 1: CART ITEMS & SUMMARY */}
        {step === 1 && (
          <>
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-space-lg gap-space-xs">
              <div>
                <span className="font-caption text-caption uppercase tracking-widest text-secondary block mb-1">
                  Đơn hàng thiết kế may đo
                </span>
                <h1 className="font-headline-lg text-headline-lg text-on-background font-normal tracking-tight">
                  Túi Đồ Tuyển Chọn
                </h1>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-desktop items-start">
              {/* Left Column (8/12) */}
              <div className="lg:col-span-8 flex flex-col gap-space-lg">
                {cart.length > 0 ? (
                  <div className="bg-surface-container-lowest rounded-lg shadow-sm overflow-visible border border-outline-variant/20">
                    {/* Table Header */}
                    <div className="bg-surface-container-low px-space-md py-space-sm hidden md:grid md:grid-cols-12 gap-space-sm text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider rounded-t-lg">
                      <div className="col-span-5">Sản phẩm &amp; Chi tiết</div>
                      <div className="col-span-2 text-center">Phân loại</div>
                      <div className="col-span-2 text-right">Đơn giá</div>
                      <div className="col-span-1 text-center">Số lượng</div>
                      <div className="col-span-2 text-right">Thành tiền</div>
                    </div>

                    <div className="divide-y divide-outline-variant/15">
                      {cart.map((item, idx) => {
                        const matchedProduct = products.find((p) => p.id === item.productId);
                        const isPopOpen = activePopconfirmKey === item.key;

                        return (
                          <div
                            key={item.key}
                            className={`p-space-md ${
                              idx % 2 === 1
                                ? "bg-surface-container-low/30"
                                : "bg-surface-container-lowest"
                            } hover:bg-surface transition-colors flex flex-col md:grid md:grid-cols-12 gap-space-sm items-center relative group`}
                          >
                            {/* Col 1: Product */}
                            <div className="w-full md:col-span-5 flex items-center gap-space-md">
                              <button
                                type="button"
                                onClick={() => matchedProduct && openQuickView(matchedProduct)}
                                className="w-20 h-[100px] shrink-0 rounded overflow-hidden bg-surface-container shadow-sm relative"
                              >
                                <SafeImage
                                  src={item.image}
                                  alt={item.name}
                                  className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                                />
                              </button>
                              <div className="flex flex-col min-w-0 pr-space-xs">
                                <span className="font-caption text-caption text-secondary uppercase tracking-wider font-semibold truncate">
                                  {item.subtitle}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => matchedProduct && openQuickView(matchedProduct)}
                                  className="font-title-md text-title-md text-on-surface font-medium hover:text-primary transition-colors truncate text-left"
                                >
                                  {item.name}
                                </button>
                                <div className="flex items-center gap-space-xs mt-1 text-on-surface-variant font-body-sm text-body-sm flex-wrap">
                                  <span className="bg-surface-container px-1.5 py-0.5 rounded text-caption font-mono">
                                    SKU: {item.sku}
                                  </span>
                                  <span className="text-caption text-primary flex items-center gap-0.5">
                                    <span className="material-symbols-outlined text-[14px]">
                                      verified
                                    </span>
                                    Chính hãng K&amp;M
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Col 2: Variant tags */}
                            <div className="w-full md:col-span-2 flex md:flex-col items-center justify-between md:justify-center gap-space-xs">
                              <span className="md:hidden font-body-sm text-body-sm text-outline">
                                Phân loại:
                              </span>
                              <div className="flex items-center gap-1.5 flex-wrap justify-center">
                                <span className="px-2 py-0.5 bg-surface-container-high text-on-surface font-label-sm text-label-sm rounded uppercase tracking-wide">
                                  Size {item.size}
                                </span>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary-fixed/50 text-on-primary-fixed-variant font-label-sm text-label-sm rounded">
                                  <span
                                    className="w-2 h-2 rounded-full inline-block border border-outline/30"
                                    style={{ backgroundColor: item.colorHex }}
                                  />
                                  {item.colorName}
                                </span>
                              </div>
                            </div>

                            {/* Col 3: Unit Price */}
                            <div className="w-full md:col-span-2 flex md:block items-center justify-between text-right">
                              <span className="md:hidden font-body-sm text-body-sm text-outline">
                                Đơn giá:
                              </span>
                              <span className="font-title-md text-title-md font-medium text-on-surface tabular-nums">
                                {formatVND(item.price)}
                              </span>
                            </div>

                            {/* Col 4: Quantity */}
                            <div className="w-full md:col-span-1 flex md:justify-center items-center justify-between">
                              <span className="md:hidden font-body-sm text-body-sm text-outline">
                                Số lượng:
                              </span>
                              <div className="inline-flex items-center bg-surface-container-low rounded p-0.5 shadow-inner">
                                <button
                                  type="button"
                                  onClick={() => updateCartQty(item.key, -1)}
                                  className="w-6 h-6 flex items-center justify-center text-outline hover:text-primary hover:bg-surface-container-lowest rounded transition-colors"
                                  title="Giảm"
                                >
                                  <span className="material-symbols-outlined text-[14px]">
                                    remove
                                  </span>
                                </button>
                                <span className="w-7 text-center font-body-sm text-body-sm font-semibold text-on-surface tabular-nums">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateCartQty(item.key, 1)}
                                  className="w-6 h-6 flex items-center justify-center text-outline hover:text-primary hover:bg-surface-container-lowest rounded transition-colors"
                                  title="Tăng"
                                >
                                  <span className="material-symbols-outlined text-[14px]">add</span>
                                </button>
                              </div>
                            </div>

                            {/* Col 5: Line Total + Popconfirm */}
                            <div className="w-full md:col-span-2 flex items-center justify-between md:justify-end gap-space-sm text-right">
                              <span className="md:hidden font-body-sm text-body-sm text-outline">
                                Thành tiền:
                              </span>
                              <div className="flex items-center gap-space-sm">
                                <span className="font-title-md text-title-md font-semibold text-primary tabular-nums">
                                  {formatVND(item.price * item.quantity)}
                                </span>

                                <div className="relative">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActivePopconfirmKey(isPopOpen ? null : item.key)
                                    }
                                    className="p-1.5 rounded text-outline hover:text-error hover:bg-error-container/40 transition-colors"
                                    title="Xóa khỏi giỏ hàng"
                                  >
                                    <span className="material-symbols-outlined text-[18px]">
                                      delete
                                    </span>
                                  </button>

                                  {isPopOpen && (
                                    <div className="absolute right-0 bottom-full mb-2 w-64 p-space-sm bg-surface-container-lowest rounded-lg shadow-xl border border-outline-variant/30 z-30">
                                      <div className="flex items-start gap-space-xs text-left mb-space-sm">
                                        <span className="material-symbols-outlined text-secondary text-[20px] shrink-0">
                                          help
                                        </span>
                                        <p className="font-body-sm text-body-sm text-on-surface">
                                          Bạn có chắc chắn muốn xóa sản phẩm này khỏi giỏ hàng?
                                        </p>
                                      </div>
                                      <div className="flex items-center justify-end gap-space-xs">
                                        <button
                                          type="button"
                                          onClick={() => setActivePopconfirmKey(null)}
                                          className="px-2.5 py-1 rounded bg-surface-container font-label-sm text-label-sm text-on-surface hover:bg-surface-container-high transition-colors"
                                        >
                                          Hủy
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            removeCartItem(item.key);
                                            setActivePopconfirmKey(null);
                                          }}
                                          className="px-2.5 py-1 rounded bg-error text-on-error font-label-sm text-label-sm hover:opacity-90 transition-opacity"
                                        >
                                          Xác nhận
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="p-space-xl rounded-xl bg-surface-container-low/60 flex flex-col items-center justify-center text-center border border-outline-variant/20">
                    <div className="w-16 h-16 rounded-full bg-surface-container-highest flex items-center justify-center mb-space-sm">
                      <span className="material-symbols-outlined text-[32px] text-outline">
                        shopping_bag
                      </span>
                    </div>
                    <h4 className="font-headline-sm text-headline-sm text-on-surface font-medium mb-1">
                      Giỏ hàng trống
                    </h4>
                    <p className="font-body-sm text-body-sm text-on-surface-variant max-w-sm mb-space-md">
                      Quý khách chưa thêm sản phẩm may đo nào vào túi hoặc phiên lưu trữ đã kết thúc.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate("products")}
                      className="inline-flex items-center gap-space-xs px-space-lg py-2.5 rounded bg-primary text-on-primary font-label-md text-label-md hover:bg-primary-container transition-colors shadow-sm"
                    >
                      <span className="material-symbols-outlined text-[18px]">search</span>
                      Khám phá sản phẩm ngay
                    </button>
                  </div>
                )}

                {/* Table Bottom Actions */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-space-md pt-space-xs">
                  <button
                    type="button"
                    onClick={() => navigate("products")}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-space-xs px-space-lg py-3 rounded bg-surface-container hover:bg-surface-container-high text-on-surface font-title-md text-title-md transition-all"
                  >
                    <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                    Tiếp tục mua sắm
                  </button>
                  {cart.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setIsClearModalOpen(true)}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-space-xs px-space-md py-3 rounded text-outline hover:text-error hover:bg-error-container/20 font-label-md text-label-md transition-all"
                    >
                      <span className="material-symbols-outlined text-[18px]">delete_sweep</span>
                      Xóa toàn bộ giỏ hàng
                    </button>
                  )}
                </div>

                {/* Tailoring Service Guarantee Banner */}
                <div className="grid grid-cols-1 gap-space-md p-space-md rounded-lg bg-surface-container-lowest shadow-sm md:grid-cols-2 border border-outline-variant/20">
                  <div className="flex items-center gap-space-sm">
                    <div className="w-10 h-10 rounded bg-secondary-fixed/50 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-secondary text-[22px]">
                        dry_cleaning
                      </span>
                    </div>
                    <div>
                      <p className="font-label-md text-label-md font-semibold text-on-surface">
                        Bảo quản lụa cao cấp
                      </p>
                      <p className="font-caption text-caption text-on-surface-variant">
                        Tặng túi bọc lụa chống bụi atelier
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-space-sm">
                    <div className="w-10 h-10 rounded bg-surface-container-high flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-outline text-[22px]">
                        local_shipping
                      </span>
                    </div>
                    <div>
                      <p className="font-label-md text-label-md font-semibold text-on-surface">
                        Vận chuyển hỏa tốc
                      </p>
                      <p className="font-caption text-caption text-on-surface-variant">
                        Giao đóng hộp trang nhã 2-4h
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Order Summary Card (4/12) */}
              <div className="lg:col-span-4 flex flex-col gap-space-md lg:sticky lg:top-[140px]">
                <div className="bg-surface-container-lowest rounded-xl shadow-md p-space-lg relative overflow-hidden border border-outline-variant/20">
                  <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-primary via-secondary to-primary-container" />

                  <div className="flex items-center justify-between pb-space-sm mb-space-md">
                    <div>
                      <h3 className="font-headline-sm text-headline-sm text-on-surface font-semibold tracking-tight">
                        Tóm Tắt Đơn Hàng
                      </h3>
                      <p className="font-caption text-caption text-secondary uppercase tracking-widest mt-0.5">
                        Atelier Checkout Summary
                      </p>
                    </div>
                    <span className="material-symbols-outlined text-primary text-[24px]">
                      receipt_long
                    </span>
                  </div>

                  {/* Calculation Lines */}
                  <div className="space-y-space-sm pb-space-md">
                    <div className="flex items-center justify-between font-body-md text-body-md text-on-surface-variant">
                      <span>Tạm tính ({cartCount} sản phẩm)</span>
                      <span className="font-medium text-on-surface tabular-nums">
                        {formatVND(cartSubtotal)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between font-body-md text-body-md text-on-surface-variant">
                      <div className="flex items-center gap-1">
                        <span>Phí vận chuyển</span>
                        <span
                          className="material-symbols-outlined text-[14px] text-outline"
                          title="Miễn phí giao hàng tiêu chuẩn cho đơn trên 1.000.000 đ"
                        >
                          info
                        </span>
                      </div>
                      {shippingFee === 0 ? (
                        <div className="flex items-center gap-1.5">
                          <span className="text-caption text-outline line-through tabular-nums">
                            45.000 đ
                          </span>
                          <span className="font-label-sm text-label-sm font-semibold text-primary bg-primary-fixed/60 px-2 py-0.5 rounded">
                            Miễn phí
                          </span>
                        </div>
                      ) : (
                        <span className="font-medium text-on-surface tabular-nums">
                          {formatVND(shippingFee)}
                        </span>
                      )}
                    </div>

                    {cartSubtotal >= 1_000_000 && (
                      <p className="font-caption text-caption text-primary flex items-center gap-1">
                        <span className="material-symbols-outlined text-[12px]">check_circle</span>
                        Đạt điều kiện miễn phí vận chuyển (Đơn &gt; 1.000.000 đ)
                      </p>
                    )}
                  </div>

                  {/* Voucher Input Section */}
                  <div className="py-space-md bg-surface-container-low/50 -mx-space-lg px-space-lg mb-space-md">
                    <label className="block font-label-md text-label-md text-on-surface font-medium mb-1.5">
                      Mã ưu đãi / Voucher giảm giá
                    </label>
                    <div className="flex items-stretch rounded overflow-hidden shadow-sm border border-outline-variant/30">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value)}
                          placeholder="Nhập mã giảm giá (MINH10)..."
                          className="w-full h-11 bg-surface-container-lowest px-space-md pr-9 text-body-md font-body-md text-on-surface uppercase tracking-wider outline-none focus:bg-surface-bright transition-colors placeholder:normal-case placeholder:tracking-normal"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-primary text-[18px]">
                          loyalty
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="px-space-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md uppercase tracking-wider transition-colors shrink-0 flex items-center justify-center"
                      >
                        Áp dụng
                      </button>
                    </div>

                    {appliedCoupon && (
                      <div className="mt-space-xs flex items-center justify-between p-space-xs bg-primary-fixed/40 rounded text-on-primary-fixed-variant">
                        <div className="flex items-center gap-1.5 font-label-sm text-label-sm font-medium">
                          <span className="material-symbols-outlined text-[16px] text-primary">
                            sell
                          </span>
                          <span>
                            Mã <strong>{appliedCoupon}</strong> áp dụng thành công (Giảm {couponLabel})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            removeCouponCode();
                            setCouponInput("");
                          }}
                          className="text-outline hover:text-error transition-colors flex items-center"
                          title="Hủy mã"
                        >
                          <span className="material-symbols-outlined text-[16px]">close</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Discounts & Grand Total */}
                  <div className="space-y-space-sm pb-space-md">
                    {discountAmount > 0 && (
                      <div className="flex items-center justify-between font-body-md text-body-md text-secondary">
                        <span className="flex items-center gap-1">
                          Giảm giá khuyến mãi
                          <span className="bg-secondary-fixed/50 px-1 rounded text-caption font-semibold">
                            -{couponLabel}
                          </span>
                        </span>
                        <span className="font-semibold tabular-nums">
                          -{formatVND(discountAmount)}
                        </span>
                      </div>
                    )}

                    <div className="pt-space-sm flex items-baseline justify-between border-t border-outline-variant/20">
                      <div>
                        <span className="font-title-md text-title-md font-bold text-on-surface block">
                          Tổng thanh toán
                        </span>
                        <span className="font-caption text-caption text-outline">
                          Đã bao gồm VAT &amp; K&amp;M Fashion
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[26px] leading-8 font-bold text-primary tabular-nums tracking-tight block">
                          {formatVND(grandTotal)}
                        </span>
                        <span className="font-caption text-caption text-secondary">
                          Đã bao gồm VAT &amp; K&amp;M Fashion
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Payment Methods */}
                  <div className="py-space-md space-y-space-sm border-t border-outline-variant/20">
                    <span className="block font-label-md text-label-md text-on-surface font-semibold uppercase tracking-wider">
                      Chọn phương thức thanh toán
                    </span>
                    <div className="space-y-2">
                      {(["cod", "vietqr", "card", "ewallet"] as PaymentMethod[]).map((method) => (
                        <label
                          key={method}
                          className={`flex items-center p-3 rounded-lg transition-all cursor-pointer shadow-xs ${
                            paymentMethod === method
                              ? "bg-primary-fixed/30 ring-1 ring-primary"
                              : "bg-surface-container-low hover:bg-surface-container"
                          }`}
                        >
                          <input
                            type="radio"
                            name="payment_method"
                            value={method}
                            checked={paymentMethod === method}
                            onChange={() => setPaymentMethod(method)}
                            className="accent-primary mr-space-sm"
                          />
                          <span className="font-body-sm text-body-sm text-on-surface font-medium">
                            {paymentLabels[method]}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Checkout CTA */}
                  <div className="pt-space-xs space-y-space-sm">
                    <button
                      type="button"
                      disabled={cart.length === 0}
                      onClick={handleProceedToStep2}
                      className="w-full py-4 px-space-lg rounded bg-primary hover:bg-primary-container disabled:opacity-50 disabled:cursor-not-allowed text-on-primary font-headline-sm text-title-md font-semibold tracking-wide transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-space-xs"
                    >
                      <span>{customer ? "Tiến hành đặt hàng & Thanh toán" : "Đăng nhập để đặt hàng"}</span>
                      <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
                    </button>

                    <div className="pt-space-xs space-y-2 text-center">
                      <div className="flex flex-wrap items-center justify-center gap-space-md text-on-surface-variant font-caption text-caption">
                        <span className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-primary text-[16px]">
                            lock
                          </span>
                          Bảo mật 100% SSL
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-secondary text-[16px]">
                            published_with_changes
                          </span>
                          Miễn phí đổi trả 7 ngày
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-primary text-[16px]">
                            verified
                          </span>
                          Chính hãng K&amp;M
                        </span>
                      </div>
                      <p className="font-caption text-caption text-outline leading-tight">
                        Bằng việc nhấn đặt hàng, quý khách đồng ý với các Điều khoản dịch vụ và Chính sách đổi trả của K&amp;M.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Concierge Card */}
                <div className="bg-surface-container-low p-space-md rounded-lg flex items-center justify-between gap-space-sm">
                  <div className="flex items-center gap-space-sm">
                    <div className="w-10 h-10 rounded-full bg-surface-container-highest flex items-center justify-center text-primary">
                      <span className="material-symbols-outlined text-[20px]">support_agent</span>
                    </div>
                    <div>
                      <p className="font-label-md text-label-md font-semibold text-on-surface">
                        Cần tư vấn hỗ trợ đặt hàng?
                      </p>
                      <p className="font-caption text-caption text-on-surface-variant">
                        Hotline chuyên gia: 0908 123 456 (09h - 21h30)
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      openStylist(
                        "Tôi đang xem giỏ hàng K&M và cần tư vấn thêm về chọn size hoặc phối đồ cho các sản phẩm đã chọn."
                      )
                    }
                    className="px-space-md py-1.5 rounded bg-surface-container-lowest hover:bg-surface-bright text-primary font-label-sm text-label-sm font-semibold transition-colors shadow-sm whitespace-nowrap"
                  >
                    Nhắn tin
                  </button>
                </div>
              </div>
            </div>
          </>
        )}

        {/* STEP 2: SHIPPING DETAILS FORM */}
        {step === 2 && (
          <div className="max-w-4xl mx-auto">
            <div className="mb-space-lg">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 text-label-md text-primary hover:underline mb-2"
              >
                <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                Quay lại giỏ hàng
              </button>
              <h1 className="font-headline-lg text-headline-lg text-on-background font-normal">
                Thông Tin Giao Hàng
              </h1>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Quý khách vui lòng nhập địa chỉ nhận hàng và ghi chú (nếu có).
              </p>
            </div>

            <form
              onSubmit={handleSubmitOrder}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
            >
              <div className="lg:col-span-7 bg-surface-container-lowest rounded-xl shadow-sm p-6 md:p-8 border border-outline-variant/20 space-y-5">
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold border-b border-outline-variant/20 pb-3">
                  Địa chỉ nhận hàng
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-label-md text-label-md font-medium text-on-surface">
                      Họ và tên người nhận <span className="text-error">*</span>
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-lg bg-surface-container-low text-body-md text-on-surface focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                    />
                    {formErrors.fullName && (
                      <p className="text-caption text-error">{formErrors.fullName}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="font-label-md text-label-md font-medium text-on-surface">
                      Số điện thoại <span className="text-error">*</span>
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-lg bg-surface-container-low text-body-md text-on-surface focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                    />
                    {formErrors.phone && (
                      <p className="text-caption text-error">{formErrors.phone}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-label-md text-label-md font-medium text-on-surface">
                      Email nhận hóa đơn điện tử
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-lg bg-surface-container-low text-body-md text-on-surface focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                    />
                    {formErrors.email && (
                      <p className="text-caption text-error">{formErrors.email}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="font-label-md text-label-md font-medium text-on-surface">
                      Tỉnh / Thành phố
                    </label>
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-lg bg-surface-container-low text-body-md text-on-surface focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                    >
                      <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                      <option value="Hà Nội">Hà Nội</option>
                      <option value="Đà Nẵng">Đà Nẵng</option>
                      <option value="Hải Phòng">Hải Phòng</option>
                      <option value="Cần Thơ">Cần Thơ</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-label-md text-label-md font-medium text-on-surface">
                    Địa chỉ chi tiết <span className="text-error">*</span>
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Số nhà, tên đường, phường/xã..."
                    className="w-full h-11 px-3.5 rounded-lg bg-surface-container-low text-body-md text-on-surface focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                  />
                  {formErrors.address && (
                    <p className="text-caption text-error">{formErrors.address}</p>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="font-label-md text-label-md font-medium text-on-surface">
                    Ghi chú giao hàng
                  </label>
                  <textarea
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="VD: Giao giờ hành chính, gọi trước khi giao..."
                    className="w-full p-3.5 rounded-lg bg-surface-container-low text-body-md text-on-surface focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none resize-none"
                  />
                </div>
              </div>

              <div className="lg:col-span-5 bg-surface-container-lowest rounded-xl shadow-md p-6 border border-outline-variant/20 space-y-4">
                <h3 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                  Xác nhận đơn hàng ({cartCount} món)
                </h3>
                <div className="max-h-60 overflow-y-auto custom-scrollbar divide-y divide-outline-variant/15 pr-1">
                  {cart.map((item) => (
                    <div key={item.key} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <SafeImage
                          src={item.image}
                          alt={item.name}
                          className="w-11 h-14 rounded object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-body-sm font-medium text-on-surface truncate">
                            {item.name}
                          </p>
                          <p className="text-caption text-outline">
                            Size {item.size} • x{item.quantity}
                          </p>
                        </div>
                      </div>
                      <span className="text-body-sm font-semibold text-primary tabular-nums shrink-0">
                        {formatVND(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-outline-variant/20 pt-3 space-y-2 text-body-sm">
                  <div className="flex justify-between text-on-surface-variant">
                    <span>Hình thức thanh toán</span>
                    <span className="font-semibold text-on-surface">
                      {paymentLabels[paymentMethod]}
                    </span>
                  </div>
                  <div className="flex justify-between text-on-surface-variant">
                    <span>Tạm tính</span>
                    <span className="tabular-nums">{formatVND(cartSubtotal)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-secondary">
                      <span>Giảm giá ({appliedCoupon})</span>
                      <span className="tabular-nums">-{formatVND(discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-title-md font-bold text-primary pt-2 border-t border-outline-variant/20">
                    <span>Tổng thanh toán</span>
                    <span className="tabular-nums">{formatVND(grandTotal)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded bg-primary hover:bg-primary-container text-on-primary font-label-md text-title-md font-semibold shadow-md transition-all flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[20px]">check_circle</span>
                  <span>Hoàn tất đặt hàng</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* STEP 3: CONFIRMATION RECEIPT */}
        {step === 3 && completedOrder && (
          <div className="max-w-2xl mx-auto bg-surface-container-lowest rounded-xl shadow-lg p-6 md:p-10 border border-outline-variant/30 text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-primary-fixed text-primary flex items-center justify-center mx-auto shadow-sm">
              <span className="material-symbols-outlined text-[36px]">verified</span>
            </div>

            <div className="space-y-1.5">
              <span className="font-caption text-caption uppercase tracking-widest text-secondary font-bold">
                K&amp;M Bespoke Atelier Receipt
              </span>
              <h1 className="font-headline-lg text-headline-lg text-primary font-normal">
                Đặt Hàng Thành Công
              </h1>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Cảm ơn quý khách <strong>{completedOrder.customerName}</strong>. Đơn hàng{" "}
                <span className="font-mono font-bold text-primary">{completedOrder.id}</span> đã
                được chuyển tới xưởng Atelier để kiểm tra và chuẩn bị đóng gói.
              </p>
            </div>

            {completedOrder.paymentMethod === "vietqr" && (
              <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/30 flex flex-col sm:flex-row items-center gap-4 text-left">
                <img
                  src={vietQrUrl(completedOrder.total, `KM ${completedOrder.id.replace("#", "")}`)}
                  alt={`Mã VietQR thanh toán ${formatVND(completedOrder.total)}`}
                  className="w-40 h-40 rounded-lg bg-white border border-outline-variant/40 object-contain shrink-0"
                />
                <div className="space-y-1 text-body-sm">
                  <p className="font-semibold text-primary">Thông tin chuyển khoản VietQR</p>
                  <p className="text-on-surface-variant">
                    Ngân hàng: <strong>{VIETQR_BANK}</strong>
                  </p>
                  <p className="text-on-surface-variant">
                    Số tài khoản: <strong className="font-mono">{VIETQR_ACCOUNT}</strong> ({VIETQR_NAME})
                  </p>
                  <p className="text-caption text-outline">
                    Quét mã bằng app ngân hàng. Đơn được xác nhận sau khi shop nhận tiền.
                  </p>
                  <p className="text-on-surface-variant">
                    Nội dung:{" "}
                    <strong className="font-mono text-primary">
                      KM {completedOrder.id.replace("#", "")}
                    </strong>{" "}
                    • Số tiền:{" "}
                    <strong className="text-primary tabular-nums">
                      {formatVND(completedOrder.total)}
                    </strong>
                  </p>
                </div>
              </div>
            )}

            {payToken && (
              <div className="p-4 rounded-xl bg-surface-container-low border border-dashed border-secondary text-left space-y-3">
                <p className="font-semibold text-primary">Cổng thanh toán mô phỏng • {completedOrder.paymentLabel}</p>
                <p className="text-body-sm text-on-surface-variant">
                  Đây là bản thử nghiệm: không cần nhập thông tin thẻ và không có giao dịch thật. Chọn kết quả cho khoản{" "}
                  <strong className="tabular-nums">{formatVND(completedOrder.total)}</strong>.
                </p>
                {payState === "failed" && (
                  <p role="alert" className="text-body-sm text-error">
                    Thanh toán không thành công. Đơn vẫn được giữ, quý khách có thể thử lại.
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={payState === "sending"}
                    onClick={() => simulatePayment(true)}
                    className="px-4 py-2 rounded bg-primary text-on-primary text-label-md font-semibold disabled:opacity-50"
                  >
                    Giả lập thành công
                  </button>
                  <button
                    type="button"
                    disabled={payState === "sending"}
                    onClick={() => simulatePayment(false)}
                    className="px-4 py-2 rounded border border-error text-error text-label-md font-semibold disabled:opacity-50"
                  >
                    Giả lập thất bại
                  </button>
                </div>
              </div>
            )}

            <div className="bg-surface-container-low/60 rounded-lg p-5 text-left space-y-3 border border-outline-variant/20">
              <div className="flex justify-between text-body-sm">
                <span className="text-outline">Thanh toán:</span>
                <span className="text-on-surface font-medium">{completedOrder.paymentStatus}</span>
              </div>
              <div className="flex justify-between text-body-sm">
                <span className="text-outline">Mã đơn hàng:</span>
                <span className="font-mono font-bold text-primary">{completedOrder.id}</span>
              </div>
              <div className="flex justify-between text-body-sm">
                <span className="text-outline">Địa chỉ giao hàng:</span>
                <span className="text-on-surface font-medium text-right">
                  {completedOrder.shippingAddress}, {completedOrder.city}
                </span>
              </div>
              <div className="flex justify-between text-body-sm">
                <span className="text-outline">Trạng thái:</span>
                <span className="px-2 py-0.5 rounded bg-secondary-fixed text-tertiary-container font-semibold text-caption">
                  {completedOrder.status}
                </span>
              </div>
              <div className="flex justify-between text-title-md font-bold pt-2 border-t border-outline-variant/20">
                <span>Tổng giá trị:</span>
                <span className="text-primary tabular-nums">{formatVND(completedOrder.total)}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate("products")}
                className="w-full sm:w-auto px-6 py-3 rounded bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold transition-all"
              >
                Tiếp tục khám phá BST
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Clear Cart Confirmation Modal (React-controlled, no window.confirm) */}
      {isClearModalOpen && (
        <div
          className="fixed inset-0 z-[100] bg-on-surface/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsClearModalOpen(false)}
        >
          <div
            className="bg-surface-container-lowest rounded-xl shadow-2xl max-w-sm w-full p-6 space-y-4 border border-outline-variant/30"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-error-container text-error flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">delete_sweep</span>
              </div>
              <div>
                <h4 className="font-title-md text-title-md font-semibold text-on-surface">
                  Xóa toàn bộ giỏ hàng?
                </h4>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Quý khách có chắc chắn muốn làm trống tất cả {cartCount} sản phẩm đang chọn?
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsClearModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={() => {
                  clearCart();
                  setIsClearModalOpen(false);
                }}
                className="px-4 py-2 rounded-lg bg-error text-on-error font-label-md text-label-md hover:opacity-90"
              >
                Xác nhận xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
