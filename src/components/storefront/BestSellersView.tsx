import React, { useMemo, useState } from "react";
import { useStore } from "../../context/StoreContext";
import { formatVND } from "../../data/mockData";
import { SafeImage } from "../common/SafeImage";

type BestsellerTab = "all" | "women" | "accessories";

export const BestSellersView: React.FC = () => {
  const {
    products,
    navigate,
    addToCart,
    openQuickView,
    wishlist,
    toggleWishlist,
  } = useStore();

  const [activeTab, setActiveTab] = useState<BestsellerTab>("all");
  const [sortBy, setSortBy] = useState<"sold" | "rating" | "price-asc">(
    "sold"
  );

  const rankedProducts = useMemo(() => {
    const base = products
      .filter((p) => p.active && (p.isBestseller || p.soldCount >= 200))
      .filter((p) => {
        if (activeTab === "women") return p.bestsellerTab === "women";
        if (activeTab === "accessories")
          return p.bestsellerTab === "accessories";
        return true;
      });

    return [...base].sort((a, b) => {
      if (sortBy === "rating") return b.rating - a.rating;
      if (sortBy === "price-asc") return a.price - b.price;
      return b.soldCount - a.soldCount;
    });
  }, [products, activeTab, sortBy]);

  const top1 = rankedProducts[0];
  const top2 = rankedProducts[1];
  const top3 = rankedProducts[2];

  const renderStockStatus = (stock: number, maxStock: number) => {
    const pct = Math.min(100, Math.round((stock / Math.max(1, maxStock)) * 100));
    const isLow = stock <= 15;
    return (
      <div className="space-y-1">
        <div className="flex justify-between text-caption font-caption">
          <span className={isLow ? "text-secondary font-semibold" : "text-primary font-semibold"}>
            {isLow ? `Sắp hết hàng (còn ${stock})` : `Sẵn kho (${stock} chiếc)`}
          </span>
          <span className="text-outline">{pct}%</span>
        </div>
        <div className="w-full h-1.5 bg-surface-container rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full ${isLow ? "bg-secondary" : "bg-primary"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col w-full">
      {/* Header */}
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
            <span className="text-primary font-semibold">Sản phẩm bán chạy</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-tertiary-fixed/50 text-tertiary font-caption text-caption rounded-full uppercase tracking-widest font-bold">
                <span className="material-symbols-outlined text-[14px]">
                  workspace_premium
                </span>
                <span>Bảng Xếp Hạng Yêu Thích Nhất</span>
              </div>
              <h1 className="font-display text-[34px] sm:text-display text-primary tracking-tight font-light uppercase">
                SẢN PHẨM BÁN CHẠY
              </h1>
              <p className="font-body-lg text-body-lg text-on-surface-variant">
                Những thiết kế biểu tượng được khách hàng tin chọn nhiều nhất
                tại K&amp;M Fashion trong mùa vừa qua.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: "all" as const, label: "Toàn bộ" },
                { key: "women" as const, label: "Thời trang Nữ" },
                { key: "accessories" as const, label: "Phụ kiện thủ công" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-4 py-2 rounded-full font-label-md text-label-md transition-all ${
                    activeTab === tab.key
                      ? "bg-primary text-on-primary font-semibold shadow-sm"
                      : "bg-surface-container-low text-on-surface-variant hover:text-primary"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Top 3 Podium Showcase */}
      {top1 && top2 && top3 && (
        <section className="w-full bg-surface-container-low py-space-xl">
          <div className="max-w-[1440px] mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop">
            <div className="text-center mb-space-lg">
              <span className="font-caption text-caption uppercase tracking-[0.2em] text-secondary font-bold">
                TOP 3 BESTSELLERS PODIUM
              </span>
              <h2 className="font-headline-lg text-headline-lg text-primary font-light">
                Top 3 Thiết Kế Dẫn Đầu Doanh Số
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-desktop items-end">
              {/* TOP #2 SILVER */}
              <article className="bg-surface-container-lowest rounded-xl overflow-hidden shadow-md border border-outline-variant/25 flex flex-col order-2 md:order-1">
                <div className="p-3 bg-surface-container flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded bg-[#d9dde2] text-[#2d3130] font-label-sm text-caption font-bold tracking-wider uppercase">
                    TOP #2 SILVER
                  </span>
                  <span className="font-caption text-caption font-bold text-primary">
                    {top2.soldCount} đã bán • 80%
                  </span>
                </div>
                <div className="relative aspect-[3/4] bg-surface-container-low overflow-hidden">
                  <SafeImage
                    src={top2.image}
                    alt={top2.name}
                    onClick={() => openQuickView(top2)}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500 cursor-pointer"
                  />
                </div>
                <div className="p-4 space-y-2">
                  <h3 className="font-title-md text-title-md font-semibold text-on-surface line-clamp-1">
                    {top2.name}
                  </h3>
                  <div className="flex items-center justify-between">
                    <span className="font-title-md text-title-md font-bold text-primary tabular-nums">
                      {formatVND(top2.price)}
                    </span>
                    <button
                      type="button"
                      onClick={() => addToCart(top2)}
                      className="px-3 py-1.5 bg-primary hover:bg-primary-container text-on-primary rounded font-label-sm text-label-sm"
                    >
                      Mua ngay
                    </button>
                  </div>
                </div>
              </article>

              {/* TOP #1 GOLD (Elevated) */}
              <article className="bg-surface-container-lowest rounded-xl overflow-hidden shadow-2xl border-2 border-tertiary-fixed-dim flex flex-col order-1 md:order-2 md:-translate-y-4">
                <div className="p-3.5 bg-primary text-on-primary flex items-center justify-between">
                  <span className="px-3 py-0.5 rounded bg-tertiary-fixed text-on-tertiary-fixed font-label-sm text-caption font-bold tracking-wider uppercase flex items-center gap-1">
                    <span
                      className="material-symbols-outlined text-[14px]"
                      style={{ fontVariationSettings: '"FILL" 1' }}
                    >
                      crown
                    </span>
                    TOP #1 GOLD
                  </span>
                  <span className="font-caption text-caption font-bold text-tertiary-fixed">
                    {top1.soldCount} đã bán • 100%
                  </span>
                </div>
                <div className="relative aspect-[3/4] bg-surface-container-low overflow-hidden">
                  <SafeImage
                    src={top1.image}
                    alt={top1.name}
                    onClick={() => openQuickView(top1)}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500 cursor-pointer"
                  />
                </div>
                <div className="p-5 space-y-3">
                  <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface line-clamp-1">
                    {top1.name}
                  </h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant line-clamp-2">
                    {top1.description}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <span className="font-headline-sm text-headline-sm font-bold text-primary tabular-nums block">
                        {formatVND(top1.price)}
                      </span>
                      {top1.originalPrice && (
                        <span className="font-caption text-caption text-outline line-through tabular-nums">
                          {formatVND(top1.originalPrice)}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => addToCart(top1)}
                      className="px-4 py-2 bg-primary hover:bg-primary-container text-on-primary rounded font-label-md text-label-md font-semibold flex items-center gap-1.5 shadow"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        shopping_bag
                      </span>
                      <span>Thêm giỏ</span>
                    </button>
                  </div>
                </div>
              </article>

              {/* TOP #3 BRONZE */}
              <article className="bg-surface-container-lowest rounded-xl overflow-hidden shadow-md border border-outline-variant/25 flex flex-col order-3">
                <div className="p-3 bg-secondary-container/40 flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded bg-secondary text-on-secondary font-label-sm text-caption font-bold tracking-wider uppercase">
                    TOP #3 BRONZE
                  </span>
                  <span className="font-caption text-caption font-bold text-secondary">
                    {top3.soldCount} đã bán • 63%
                  </span>
                </div>
                <div className="relative aspect-[3/4] bg-surface-container-low overflow-hidden">
                  <SafeImage
                    src={top3.image}
                    alt={top3.name}
                    onClick={() => openQuickView(top3)}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500 cursor-pointer"
                  />
                </div>
                <div className="p-4 space-y-2">
                  <h3 className="font-title-md text-title-md font-semibold text-on-surface line-clamp-1">
                    {top3.name}
                  </h3>
                  <div className="flex items-center justify-between">
                    <span className="font-title-md text-title-md font-bold text-primary tabular-nums">
                      {formatVND(top3.price)}
                    </span>
                    <button
                      type="button"
                      onClick={() => addToCart(top3)}
                      className="px-3 py-1.5 bg-primary hover:bg-primary-container text-on-primary rounded font-label-sm text-label-sm"
                    >
                      Mua ngay
                    </button>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>
      )}

      {/* Full Ranked Grid #1 - #8 */}
      <section className="w-full bg-surface py-space-xl">
        <div className="max-w-[1440px] mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop space-y-space-lg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="font-headline-md text-headline-md font-semibold text-on-surface">
              Bảng Xếp Hạng Chi Tiết ({rankedProducts.slice(0, 8).length} sản
              phẩm)
            </h2>
            <div className="flex items-center gap-2">
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                Sắp xếp:
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="bg-surface-container-lowest border border-outline-variant/40 rounded px-3 py-1.5 text-body-sm outline-none cursor-pointer"
              >
                <option value="sold">Số lượng đã bán</option>
                <option value="rating">Đánh giá cao nhất</option>
                <option value="price-asc">Giá thấp đến cao</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter">
            {rankedProducts.slice(0, 8).map((product, index) => {
              const isFav = wishlist.includes(product.id);
              return (
                <article
                  key={product.id}
                  className="group bg-surface-container-lowest rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div className="relative w-full aspect-[3/4] bg-surface-container-low overflow-hidden">
                    <SafeImage
                      src={product.image}
                      alt={product.name}
                      onClick={() => openQuickView(product)}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 cursor-pointer"
                    />
                    <span
                      className={`absolute top-3 left-3 w-8 h-8 rounded-full flex items-center justify-center font-label-md font-bold shadow ${
                        index === 0
                          ? "bg-tertiary-fixed text-on-tertiary-fixed"
                          : index < 3
                          ? "bg-primary text-on-primary"
                          : "bg-surface-container-lowest text-primary"
                      }`}
                    >
                      #{index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      className={`absolute top-3 right-3 w-8 h-8 rounded-full bg-surface-container-lowest/90 flex items-center justify-center shadow-xs ${
                        isFav
                          ? "text-error"
                          : "text-outline hover:text-error"
                      }`}
                    >
                      <span
                        className="material-symbols-outlined text-[18px]"
                        style={
                          isFav
                            ? { fontVariationSettings: '"FILL" 1' }
                            : undefined
                        }
                      >
                        favorite
                      </span>
                    </button>
                  </div>

                  <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-caption font-caption text-outline">
                        <span>{product.sku}</span>
                        <span className="text-primary font-semibold">
                          Đã bán {product.soldCount}
                        </span>
                      </div>
                      <h3
                        onClick={() => openQuickView(product)}
                        className="font-title-md text-title-md font-semibold text-on-surface line-clamp-1 hover:text-primary cursor-pointer"
                      >
                        {product.name}
                      </h3>
                      <div className="flex items-center gap-1 text-[#C4A675]">
                        <span
                          className="material-symbols-outlined text-[14px]"
                          style={{ fontVariationSettings: '"FILL" 1' }}
                        >
                          star
                        </span>
                        <span className="font-body-sm text-on-surface font-medium">
                          {product.rating.toFixed(1)}
                        </span>
                        <span className="font-caption text-outline">
                          ({product.reviewCount} đánh giá)
                        </span>
                      </div>
                      {renderStockStatus(product.stock, product.maxStock)}
                    </div>

                    <div className="pt-2 border-t border-surface-container flex items-center justify-between">
                      <span className="font-title-md text-title-md font-bold text-primary tabular-nums">
                        {formatVND(product.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => addToCart(product)}
                        className="px-3 py-1.5 bg-surface-container-low hover:bg-primary hover:text-on-primary text-primary rounded font-label-sm text-label-sm font-semibold transition-colors"
                      >
                        Thêm giỏ
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
