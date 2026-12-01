import React, { useMemo, useState } from "react";
import { useStore } from "../../context/StoreContext";
import { formatVND } from "../../data/mockData";
import { SafeImage } from "../common/SafeImage";

type NewFilterTag = "all" | "dress" | "shirt-blazer" | "accessories";

export const NewArrivalsView: React.FC = () => {
  const {
    products,
    navigate,
    addToCart,
    openQuickView,
    wishlist,
    toggleWishlist,
    openStylist,
  } = useStore();

  const [activeTag, setActiveTag] = useState<NewFilterTag>("all");
  const [page, setPage] = useState(1);

  const newArrivals = useMemo(() => {
    const list = products.filter((p) => p.active && (p.isNew || p.badge === "MỚI"));
    if (activeTag === "dress") {
      return list.filter((p) => p.category === "vay-dam");
    }
    if (activeTag === "shirt-blazer") {
      return list.filter(
        (p) => p.category === "ao-blazer" || p.category === "quan-tay"
      );
    }
    if (activeTag === "accessories") {
      return list.filter((p) => p.filterGroup === "phu-kien");
    }
    return list;
  }, [products, activeTag]);

  const pageSize = 6;
  const totalPages = Math.max(1, Math.ceil(newArrivals.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const displayed = newArrivals.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  return (
    <div className="flex flex-col w-full">
      {/* Editorial Header */}
      <section className="w-full bg-surface-container-lowest pt-6 pb-8 border-b border-outline-variant/20">
        <div className="max-w-[1440px] mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop">
          <nav className="flex items-center gap-space-xs text-caption font-caption uppercase tracking-wider text-outline mb-4">
            <button
              type="button"
              onClick={() => navigate("home")}
              className="hover:text-primary transition-colors"
            >
              Trang chủ
            </button>
            <span className="material-symbols-outlined text-[12px]">
              chevron_right
            </span>
            <span className="text-primary font-semibold">Sản phẩm mới</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
            <div className="max-w-3xl space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary-fixed/40 text-primary font-caption text-caption rounded-full uppercase tracking-widest font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                <span>Bộ sưu tập thu đông 2025</span>
              </div>
              <h1 className="font-display text-[34px] sm:text-display text-primary tracking-tight font-light uppercase">
                BỘ SƯU TẬP MỚI VỀ
              </h1>
              <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl leading-relaxed">
                Những thiết kế mới ra mắt từ xưởng may đo K&amp;M — tôn vinh
                đường nét thanh lịch Á Đông với lụa tơ tằm, linen dệt mộc và
                cashmere cao cấp.
              </p>
            </div>
            <div className="flex items-center gap-4 text-body-sm text-outline">
              <span className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] text-primary">
                  new_releases
                </span>
                <span>{newArrivals.length} Thiết kế mới nhất</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Tag Filter Bar */}
      <section className="w-full bg-surface/95 backdrop-blur-md py-space-md sticky top-[120px] z-30 shadow-sm">
        <div className="max-w-[1440px] mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop flex items-center justify-between gap-4 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-2 whitespace-nowrap">
            {[
              { key: "all" as const, label: "Tất cả mới" },
              { key: "dress" as const, label: "Đầm dạ hội mới" },
              { key: "shirt-blazer" as const, label: "Áo sơ mi & Blazer mới" },
              { key: "accessories" as const, label: "Phụ kiện giới hạn" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTag(tab.key);
                  setPage(1);
                }}
                className={`px-4 py-2 rounded-full font-label-md text-label-md transition-all ${
                  activeTag === tab.key
                    ? "bg-primary text-on-primary font-semibold shadow-sm"
                    : "bg-surface-container-lowest text-on-surface-variant hover:text-primary hover:bg-surface-container"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="hidden md:inline-block font-body-sm text-body-sm text-outline shrink-0">
            Cập nhật hàng tuần tại Showroom K&amp;M
          </span>
        </div>
      </section>

      {/* 3-Column Product Grid with Corner Ribbon */}
      <section className="w-full bg-surface py-space-xl">
        <div className="max-w-[1440px] mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop space-y-space-xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-desktop">
            {displayed.map((product) => {
              const isFav = wishlist.includes(product.id);
              return (
                <article
                  key={product.id}
                  className="group bg-surface-container-lowest rounded-xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
                >
                  <div className="relative w-full aspect-[3/4] overflow-hidden bg-surface-container-low">
                    <SafeImage
                      src={product.image}
                      alt={product.name}
                      onClick={() => openQuickView(product)}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 cursor-pointer"
                    />

                    {/* Angled MỚI Corner Ribbon */}
                    <div className="absolute top-4 -left-8 w-28 bg-primary text-on-primary text-center py-1 -rotate-45 font-label-sm text-caption font-bold uppercase tracking-widest shadow-md">
                      MỚI
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      className={`absolute top-3 right-3 w-9 h-9 rounded-full bg-surface-container-lowest/90 backdrop-blur-sm flex items-center justify-center shadow-sm transition-colors ${
                        isFav
                          ? "text-error"
                          : "text-outline hover:text-error"
                      }`}
                    >
                      <span
                        className="material-symbols-outlined text-[19px]"
                        style={
                          isFav
                            ? { fontVariationSettings: '"FILL" 1' }
                            : undefined
                        }
                      >
                        favorite
                      </span>
                    </button>

                    {/* Hover Overlay Actions */}
                    <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <button
                        type="button"
                        onClick={() => openQuickView(product)}
                        className="flex-1 py-2.5 bg-surface-container-lowest/95 hover:bg-surface-container-lowest text-primary font-label-md text-label-md font-semibold rounded shadow-md backdrop-blur-sm"
                      >
                        Xem nhanh
                      </button>
                      <button
                        type="button"
                        onClick={() => addToCart(product)}
                        className="flex-1 py-2.5 bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold rounded shadow-md flex items-center justify-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          shopping_bag
                        </span>
                        <span>Thêm giỏ</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-space-md flex flex-col flex-1 justify-between gap-2">
                    <div>
                      <div className="flex items-center justify-between text-caption font-caption uppercase tracking-wider text-outline mb-1">
                        <span className="text-secondary font-semibold">
                          {product.categoryLabel}
                        </span>
                        <span>{product.sku}</span>
                      </div>
                      <h3
                        onClick={() => openQuickView(product)}
                        className="font-title-md text-title-md text-on-surface font-semibold group-hover:text-primary transition-colors line-clamp-1 cursor-pointer"
                      >
                        {product.name}
                      </h3>
                      <p className="font-body-sm text-body-sm text-on-surface-variant line-clamp-1 mt-0.5">
                        {product.material}
                      </p>
                    </div>
                    <div className="pt-2 flex items-center justify-between border-t border-surface-container">
                      <span className="font-title-md text-title-md font-bold text-primary tabular-nums">
                        {formatVND(product.price)}
                      </span>
                      <span className="font-caption text-caption text-outline">
                        Còn {product.stock} chiếc
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2">
              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setPage(i + 1)}
                  className={`w-9 h-9 rounded font-label-md font-semibold transition-colors ${
                    safePage === i + 1
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container-lowest text-on-surface hover:bg-surface-container"
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}

          {/* 2-Card Tailoring Assurance Strip */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
            <div className="p-space-lg rounded-xl bg-surface-container-lowest shadow-sm border border-outline-variant/20 flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-primary-fixed/40 text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px]">
                  content_cut
                </span>
              </div>
              <div className="space-y-1">
                <h4 className="font-title-md text-title-md font-semibold text-on-surface">
                  Dịch Vụ Chỉnh Sửa &amp; May Đo Theo Số Đo Riêng
                </h4>
                <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                  Mọi mẫu thiết kế mới về đều được hỗ trợ điều chỉnh chiều dài
                  tay áo, gấu quần hoặc hạ eo miễn phí tại Atelier K&amp;M.
                </p>
              </div>
            </div>
            <div className="p-space-lg rounded-xl bg-surface-container-lowest shadow-sm border border-outline-variant/20 flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-secondary-fixed/50 text-secondary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px]">
                  auto_awesome
                </span>
              </div>
              <div className="space-y-1">
                <h4 className="font-title-md text-title-md font-semibold text-on-surface">
                  Cần Tư Vấn Phối Đồ Với BST Mới?
                </h4>
                <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                  Trò chuyện ngay với K&amp;M Stylist AI để được gợi ý kích cỡ
                  và cách kết hợp phụ kiện chuẩn gu.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    openStylist(
                      "Tư vấn giúp tôi phối đồ từ Bộ sưu tập Thu Đông mới về của K&M"
                    )
                  }
                  className="text-primary font-label-md text-label-md font-semibold hover:underline inline-flex items-center gap-1 pt-1"
                >
                  <span>Hỏi Stylist AI ngay</span>
                  <span className="material-symbols-outlined text-[16px]">
                    arrow_forward
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
