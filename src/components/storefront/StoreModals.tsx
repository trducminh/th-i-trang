import React, { useEffect, useState } from "react";
import { useStore } from "../../context/StoreContext";
import { formatVND, HERO_SLIDES } from "../../data/mockData";
import { SafeImage } from "../common/SafeImage";

export const StoreModals: React.FC = () => {
  const {
    cart,
    cartCount,
    cartSubtotal,
    updateCartQty,
    removeCartItem,
    isCartDrawerOpen,
    closeCartDrawer,
    navigate,
    quickViewProduct,
    closeQuickView,
    addToCart,
    isAuthModalOpen,
    closeAuthModal,
    loginCustomer,
    isLookbookModalOpen,
    closeLookbookModal,
    showToast,
  } = useStore();

  const [qvSize, setQvSize] = useState("S");
  const [qvColorIndex, setQvColorIndex] = useState(0);
  const [qvQty, setQvQty] = useState(1);

  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");

  useEffect(() => {
    if (quickViewProduct) {
      setQvSize(quickViewProduct.sizes[0] || "M");
      setQvColorIndex(0);
      setQvQty(1);
    }
  }, [quickViewProduct]);

  const handleQuickAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail.trim() || !authPassword) {
      showToast("Vui lòng nhập đầy đủ email và mật khẩu.", "error");
      return;
    }
    loginCustomer(authEmail.trim());
    setAuthEmail("");
    setAuthPassword("");
  };

  return (
    <>
      {/* 1. Cart Drawer */}
      <div
        onClick={closeCartDrawer}
        className={`fixed inset-0 bg-on-background/45 backdrop-blur-sm z-[60] transition-opacity duration-300 ${
          isCartDrawerOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      />
      <aside
        className={`fixed top-0 right-0 h-full w-full max-w-md bg-surface-container-lowest shadow-2xl z-[70] flex flex-col transform transition-transform duration-300 ease-in-out ${
          isCartDrawerOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="p-space-md border-b border-outline-variant/30 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[24px]">
              shopping_bag
            </span>
            <h3 className="font-title-md text-title-md font-bold text-on-surface">
              Giỏ Hàng Atelier
            </h3>
            <span className="bg-primary-fixed/40 text-primary font-caption text-caption px-2 py-0.5 rounded-full font-bold">
              {cartCount} món
            </span>
          </div>
          <button
            type="button"
            onClick={closeCartDrawer}
            className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-outline hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-space-md space-y-3 custom-scrollbar">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-3">
              <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center text-outline">
                <span className="material-symbols-outlined text-[32px]">
                  shopping_bag
                </span>
              </div>
              <p className="font-title-md text-title-md text-on-surface font-medium">
                Giỏ hàng đang trống
              </p>
              <p className="font-body-sm text-body-sm text-on-surface-variant max-w-xs">
                Khám phá ngay các thiết kế may đo tinh xảo của K&amp;M Fashion.
              </p>
              <button
                type="button"
                onClick={() => {
                  closeCartDrawer();
                  navigate("products");
                }}
                className="px-4 py-2 bg-primary text-on-primary rounded font-label-md text-label-md"
              >
                Khám phá sản phẩm
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.key}
                className="flex gap-3 p-2.5 rounded-lg bg-surface-container-low/60 border border-outline-variant/20"
              >
                <SafeImage
                  src={item.image}
                  alt={item.name}
                  className="w-16 h-20 rounded object-cover shrink-0 bg-surface-container"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-label-md text-label-md font-semibold text-on-surface line-clamp-1">
                        {item.name}
                      </h4>
                      <button
                        type="button"
                        onClick={() => removeCartItem(item.key)}
                        className="text-outline hover:text-error"
                        title="Xóa sản phẩm"
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          delete
                        </span>
                      </button>
                    </div>
                    <p className="font-caption text-caption text-outline mt-0.5">
                      Size: {item.size} • Màu: {item.colorName}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div className="inline-flex items-center bg-surface-container-lowest border border-outline-variant/40 rounded">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.key, -1)}
                        className="w-6 h-6 flex items-center justify-center text-on-surface-variant hover:text-primary"
                      >
                        -
                      </button>
                      <span className="px-2 text-body-sm font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.key, 1)}
                        className="w-6 h-6 flex items-center justify-center text-on-surface-variant hover:text-primary"
                      >
                        +
                      </button>
                    </div>
                    <span className="font-label-md text-label-md font-bold text-primary tabular-nums">
                      {formatVND(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-space-md border-t border-outline-variant/30 bg-surface-container-low/40 space-y-3">
          <div className="flex justify-between items-center">
            <span className="font-body-md text-body-md text-on-surface-variant">
              Tổng thanh toán:
            </span>
            <span className="font-headline-sm text-headline-sm font-bold text-primary tabular-nums">
              {formatVND(cartSubtotal)}
            </span>
          </div>
          <div className="text-caption font-caption text-outline flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px] text-primary">
              verified
            </span>
            Miễn phí may chỉnh sửa số đo &amp; giao hàng toàn quốc
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={closeCartDrawer}
              className="py-2.5 px-3 border border-outline-variant hover:bg-surface-container rounded font-label-md text-label-md text-on-surface font-semibold transition-colors"
            >
              Tiếp tục xem
            </button>
            <button
              type="button"
              onClick={() => {
                closeCartDrawer();
                navigate("cart");
              }}
              className="py-2.5 px-3 bg-primary hover:bg-primary-container text-on-primary rounded font-label-md text-label-md font-semibold transition-colors shadow-md flex items-center justify-center gap-1"
            >
              <span>Thanh toán</span>
              <span className="material-symbols-outlined text-[18px]">
                arrow_forward
              </span>
            </button>
          </div>
        </div>
      </aside>

      {/* 2. Quick View Modal */}
      {quickViewProduct && (
        <div
          onClick={closeQuickView}
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-on-background/60 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-surface-container-lowest rounded-lg max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl flex flex-col md:flex-row relative"
          >
            <button
              type="button"
              onClick={closeQuickView}
              className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface flex items-center justify-center"
            >
              <span className="material-symbols-outlined text-[20px]">
                close
              </span>
            </button>
            <div className="w-full md:w-1/2 aspect-[3/4] md:aspect-auto bg-surface-container-low">
              <SafeImage
                src={quickViewProduct.image}
                alt={quickViewProduct.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="w-full md:w-1/2 p-space-lg flex flex-col justify-between overflow-y-auto gap-4">
              <div className="space-y-space-sm">
                <div className="inline-block px-2 py-0.5 bg-primary-fixed/40 text-primary font-caption text-caption uppercase rounded tracking-wider font-semibold">
                  Thiết kế Atelier • SKU: {quickViewProduct.sku}
                </div>
                <h3 className="font-headline-sm text-headline-sm font-medium text-on-surface leading-snug">
                  {quickViewProduct.name}
                </h3>
                <div className="flex items-baseline gap-2">
                  <span className="font-headline-md text-headline-md font-bold text-primary tabular-nums">
                    {formatVND(quickViewProduct.price)}
                  </span>
                  {quickViewProduct.originalPrice && (
                    <span className="text-body-sm font-body-sm text-outline line-through tabular-nums">
                      {formatVND(quickViewProduct.originalPrice)}
                    </span>
                  )}
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                  {quickViewProduct.description}
                </p>
                <p className="font-caption text-caption text-secondary font-medium">
                  Chất liệu: {quickViewProduct.material}
                </p>

                <div>
                  <label className="block font-label-md text-label-md font-semibold text-on-surface mb-1.5">
                    Chọn kích thước:
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {quickViewProduct.sizes.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setQvSize(sz)}
                        className={`px-3 py-1.5 rounded text-body-sm font-medium border transition-colors ${
                          qvSize === sz
                            ? "border-primary bg-primary text-on-primary"
                            : "border-outline-variant hover:border-primary text-on-surface"
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                {quickViewProduct.colors.length > 0 && (
                  <div>
                    <label className="block font-label-md text-label-md font-semibold text-on-surface mb-1.5">
                      Màu sắc:{" "}
                      <span className="text-primary font-normal">
                        {quickViewProduct.colors[qvColorIndex]?.name}
                      </span>
                    </label>
                    <div className="flex items-center gap-2">
                      {quickViewProduct.colors.map((c, idx) => (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() => setQvColorIndex(idx)}
                          title={c.name}
                          style={{ backgroundColor: c.hex }}
                          className={`w-6 h-6 rounded-full border border-outline-variant/50 transition-transform ${
                            qvColorIndex === idx
                              ? "ring-2 ring-primary ring-offset-2 scale-110"
                              : ""
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block font-label-md text-label-md font-semibold text-on-surface mb-1.5">
                    Số lượng:
                  </label>
                  <div className="inline-flex items-center border border-outline-variant rounded">
                    <button
                      type="button"
                      onClick={() => setQvQty((q) => Math.max(1, q - 1))}
                      className="px-3 py-1 hover:bg-surface-container text-on-surface-variant font-bold"
                    >
                      -
                    </button>
                    <span className="px-3 py-1 font-semibold text-on-surface tabular-nums">
                      {qvQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQvQty((q) => q + 1)}
                      className="px-3 py-1 hover:bg-surface-container text-on-surface-variant font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const chosenColor = quickViewProduct.colors[qvColorIndex];
                  addToCart(quickViewProduct, {
                    size: qvSize,
                    colorName: chosenColor?.name,
                    colorHex: chosenColor?.hex,
                    quantity: qvQty,
                  });
                  closeQuickView();
                }}
                className="w-full py-3 bg-primary hover:bg-primary-container text-on-primary rounded font-label-md text-label-md font-semibold flex items-center justify-center gap-2 transition-colors shadow-md"
              >
                <span className="material-symbols-outlined text-[20px]">
                  shopping_bag
                </span>
                <span>Thêm vào giỏ hàng ngay</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Quick Auth Modal */}
      {isAuthModalOpen && (
        <div
          onClick={closeAuthModal}
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-on-background/60 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-surface-container-lowest rounded-lg max-w-sm w-full p-space-lg shadow-2xl relative"
          >
            <button
              type="button"
              onClick={closeAuthModal}
              className="absolute top-3 right-3 w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-outline"
            >
              <span className="material-symbols-outlined text-[20px]">
                close
              </span>
            </button>
            <div className="text-center space-y-1 mb-4">
              <div className="w-12 h-12 rounded-full bg-primary-fixed/40 text-primary mx-auto flex items-center justify-center">
                <span className="material-symbols-outlined text-[26px]">
                  person
                </span>
              </div>
              <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
                Tài Khoản Thành Viên
              </h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Đăng nhập để xem lịch sử may đo và ưu đãi tích lũy
              </p>
            </div>
            <form onSubmit={handleQuickAuth} className="space-y-3">
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="Email hoặc số điện thoại"
                className="w-full px-3 py-2 border border-outline-variant rounded text-body-sm outline-none focus:border-primary"
              />
              <input
                type="password"
                required
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="Mật khẩu"
                className="w-full px-3 py-2 border border-outline-variant rounded text-body-sm outline-none focus:border-primary"
              />
              <button
                type="submit"
                className="w-full py-2.5 bg-primary hover:bg-primary-container text-on-primary rounded font-label-md text-label-md font-semibold transition-colors shadow-md"
              >
                Đăng Nhập
              </button>
              <div className="flex items-center justify-between pt-2 text-caption font-caption">
                <button
                  type="button"
                  onClick={() => {
                    closeAuthModal();
                    navigate("account");
                  }}
                  className="text-primary font-semibold hover:underline"
                >
                  Đăng ký tài khoản mới
                </button>
                <button
                  type="button"
                  onClick={() =>
                    showToast(
                      "Vui lòng liên hệ hotline 1900 6868 để được cấp lại mật khẩu.",
                      "info"
                    )
                  }
                  className="text-secondary hover:underline"
                >
                  Quên mật khẩu?
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Lookbook Preview Modal */}
      {isLookbookModalOpen && (
        <div
          onClick={closeLookbookModal}
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-on-background/70 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-surface-container-lowest rounded-lg max-w-3xl w-full p-space-lg shadow-2xl relative max-h-[90vh] overflow-y-auto"
          >
            <button
              type="button"
              onClick={closeLookbookModal}
              className="absolute top-4 right-4 w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-outline"
            >
              <span className="material-symbols-outlined text-[20px]">
                close
              </span>
            </button>
            <div className="mb-4">
              <span className="font-caption text-caption uppercase text-primary font-bold tracking-wider">
                LOOKBOOK XUÂN HÈ 2025
              </span>
              <h3 className="font-headline-md text-headline-md font-light text-on-surface">
                Bản Giao Hưởng Vải Mộc &amp; Phom Dáng Á Đông
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <SafeImage
                  src={HERO_SLIDES[0].image}
                  alt="Look 1"
                  className="w-full aspect-[3/4] object-cover rounded shadow-sm"
                />
                <p className="font-body-sm text-body-sm text-on-surface font-medium">
                  Look 01: Áo Blazer Linen Xanh Rêu &amp; Quần Suông Ivory
                </p>
              </div>
              <div className="space-y-2">
                <SafeImage
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuDAeBBGJCCT9Dbvy0gUTX0wEX7bgJb8QNzje0bmbVEXvkZZIIi-A9Y3CiJ7O_KSaPZSPsLCboCyCla45HO9BU9BB4-sTsDHzGgSwIjO3yi1c310-KXEQBIxk_vnGwEcwp4JxQtX4abI3IdEn7uVHGOlOY7amj1sMgFNSCjgjM8ChX2Mqa-E1M3gDpi_Sk70q4TpvrI0f3pY1Of2tLPYZY-hNNX2MlNtLuEUx53y-Jos3ts2iNNR1Ro67g"
                  alt="Look 2"
                  className="w-full aspect-[3/4] object-cover rounded shadow-sm"
                />
                <p className="font-body-sm text-body-sm text-on-surface font-medium">
                  Look 02: Đầm Lụa Midi Cổ Yếm Nhuộm Trầm Tự Nhiên
                </p>
              </div>
            </div>
            <div className="pt-4 text-center">
              <button
                type="button"
                onClick={() => {
                  closeLookbookModal();
                  navigate("collections");
                }}
                className="px-6 py-2.5 bg-primary text-on-primary rounded font-label-md text-label-md font-semibold hover:bg-primary-container transition-colors"
              >
                Khám phá toàn bộ bộ sưu tập
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
