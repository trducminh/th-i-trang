import React, { useEffect, useState } from "react";
import { useStore } from "../../context/StoreContext";
import { formatVND, HERO_SLIDES } from "../../data/mockData";
import { SafeImage } from "../common/SafeImage";

type HomeFilterGroup = "all" | "ao-dam" | "quan-tay" | "phu-kien";

export const HomeView: React.FC = () => {
  const {
    products,
    navigate,
    addToCart,
    openQuickView,
    openLookbookModal,
    wishlist,
    toggleWishlist,
    openStylist,
  } = useStore();

  const [activeSlide, setActiveSlide] = useState(0);
  const [filterGroup, setFilterGroup] = useState<HomeFilterGroup>("all");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const activeProducts = products.filter((p) => p.active);
  const filtered =
    filterGroup === "all"
      ? activeProducts
      : activeProducts.filter((p) => p.filterGroup === filterGroup);

  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const displayedProducts = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  return (
    <div className="flex flex-col w-full">
      {/* 1. Hero Carousel */}
      <section className="relative w-full h-[540px] sm:h-[620px] lg:h-[680px] overflow-hidden bg-primary">
        {HERO_SLIDES.map((slide, idx) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-700 ${
              idx === activeSlide
                ? "opacity-100 pointer-events-auto z-10"
                : "opacity-0 pointer-events-none z-0"
            }`}
          >
            <SafeImage
              src={slide.image}
              alt={slide.title}
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0e2d25]/90 via-[#154539]/65 to-transparent" />
            <div className="absolute inset-0 max-w-[1440px] mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop flex items-center">
              <div className="max-w-xl text-on-primary space-y-5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-surface-container-lowest/15 backdrop-blur-md border border-white/20 text-primary-fixed font-caption text-caption uppercase tracking-widest font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-tertiary-fixed" />
                  <span>{slide.tag}</span>
                </div>
                <h1 className="font-display text-[34px] sm:text-display font-light leading-[1.12] tracking-tight whitespace-pre-line uppercase">
                  {slide.title}
                </h1>
                <p className="font-body-lg text-body-lg text-primary-fixed/90 leading-relaxed max-w-md">
                  {slide.description}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => navigate(slide.primaryTarget)}
                    className="px-6 py-3 bg-surface-container-lowest hover:bg-primary-fixed text-primary font-label-md text-label-md font-bold uppercase tracking-wider rounded shadow-lg transition-all flex items-center gap-2"
                  >
                    <span>{slide.primaryCta}</span>
                    <span className="material-symbols-outlined text-[18px]">
                      arrow_forward
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={openLookbookModal}
                    className="px-5 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/30 text-on-primary font-label-md text-label-md font-semibold rounded transition-all"
                  >
                    {slide.secondaryCta}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}

        {/* Carousel Arrows */}
        <button
          type="button"
          aria-label="Slide trước"
          onClick={() =>
            setActiveSlide(
              (prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
            )
          }
          className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/25 hover:bg-black/45 text-white backdrop-blur-sm items-center justify-center transition-colors"
        >
          <span className="material-symbols-outlined text-[22px]">
            chevron_left
          </span>
        </button>
        <button
          type="button"
          aria-label="Slide tiếp theo"
          onClick={() =>
            setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length)
          }
          className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/25 hover:bg-black/45 text-white backdrop-blur-sm items-center justify-center transition-colors"
        >
          <span className="material-symbols-outlined text-[22px]">
            chevron_right
          </span>
        </button>

        {/* Dots */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => setActiveSlide(idx)}
              aria-label={`Chọn slide ${idx + 1}`}
              className={`h-2 rounded-full transition-all ${
                idx === activeSlide
                  ? "w-8 bg-tertiary-fixed"
                  : "w-2 bg-white/50 hover:bg-white/80"
              }`}
            />
          ))}
        </div>
      </section>

      {/* 2. Value Proposition Bar */}
      <section className="w-full bg-surface-container-lowest border-b border-outline-variant/25">
        <div className="max-w-[1440px] mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop py-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-primary-fixed/35 text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]">
                straighten
              </span>
            </div>
            <div>
              <h3 className="font-title-md text-title-md font-semibold text-on-surface">
                May Đo Chuẩn Phom Á Đông
              </h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Miễn phí chỉnh sửa gấu, eo và độ ôm theo số đo cá nhân
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-secondary-container/45 text-secondary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]">
                eco
              </span>
            </div>
            <div>
              <h3 className="font-title-md text-title-md font-semibold text-on-surface">
                100% Vải Tự Nhiên Thượng Hạng
              </h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Linen dệt mộc Pháp, Lụa Bảo Lộc &amp; Len Ý chứng nhận bền vững
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-primary-fixed/35 text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]">
                local_shipping
              </span>
            </div>
            <div>
              <h3 className="font-title-md text-title-md font-semibold text-on-surface">
                Giao Hỏa Tốc &amp; Đổi Trả 7 Ngày
              </h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Miễn phí vận chuyển toàn quốc cho đơn hàng từ 1.000.000 đ
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Featured Products Grid */}
      <section className="w-full bg-surface py-space-xl">
        <div className="max-w-[1440px] mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop space-y-space-lg">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-md">
            <div>
              <span className="font-caption text-caption uppercase tracking-[0.2em] text-secondary font-bold">
                TUYỂN CHỌN MÙA MỚI • K&amp;M ATELIER
              </span>
              <h2 className="font-headline-lg text-headline-lg text-primary font-light tracking-tight mt-1">
                Sản Phẩm Nổi Bật
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: "all" as const, label: "Tất cả" },
                { key: "ao-dam" as const, label: "Áo & Đầm" },
                { key: "quan-tay" as const, label: "Quần Tây" },
                { key: "phu-kien" as const, label: "Phụ kiện" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setFilterGroup(tab.key);
                    setPage(1);
                  }}
                  className={`px-4 py-2 rounded-full font-label-md text-label-md transition-all ${
                    filterGroup === tab.key
                      ? "bg-primary text-on-primary font-semibold shadow-sm"
                      : "bg-surface-container-lowest text-on-surface-variant hover:text-primary hover:bg-surface-container"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter">
            {displayedProducts.map((product) => {
              const isFav = wishlist.includes(product.id);
              return (
                <article
                  key={product.id}
                  className="group bg-surface-container-lowest rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col justify-between border border-outline-variant/15"
                >
                  <div className="relative w-full aspect-[3/4] overflow-hidden bg-surface-container-low">
                    <SafeImage
                      src={product.image}
                      alt={product.name}
                      onClick={() => openQuickView(product)}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 cursor-pointer"
                    />

                    {/* Badges */}
                    <div className="absolute top-3 left-3 flex flex-col gap-1 items-start">
                      {product.discountBadge && (
                        <span className="bg-secondary text-on-secondary font-label-sm text-caption uppercase px-2 py-0.5 rounded tracking-wider shadow-xs">
                          {product.discountBadge}
                        </span>
                      )}
                      {product.badge && (
                        <span className="bg-primary text-on-primary font-label-sm text-caption uppercase px-2 py-0.5 rounded tracking-wider shadow-xs">
                          {product.badge}
                        </span>
                      )}
                    </div>

                    {/* Wishlist */}
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      aria-label="Yêu thích"
                      className={`absolute top-3 right-3 w-8 h-8 rounded-full bg-surface-container-lowest/90 backdrop-blur-sm flex items-center justify-center shadow-xs transition-colors ${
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

                    {/* Hover Quick View */}
                    <div className="absolute inset-x-3 bottom-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex gap-2">
                      <button
                        type="button"
                        onClick={() => openQuickView(product)}
                        className="flex-1 py-2 bg-surface-container-lowest/95 hover:bg-surface-container-lowest text-primary font-label-sm text-label-sm font-semibold rounded shadow-md backdrop-blur-sm transition-colors"
                      >
                        Xem nhanh
                      </button>
                    </div>
                  </div>

                  <div className="p-space-md flex flex-col flex-1 justify-between gap-space-sm">
                    <div>
                      <div className="flex items-center justify-between text-caption font-caption text-outline uppercase tracking-wider mb-1">
                        <span>{product.categoryLabel}</span>
                        <span>SKU: {product.sku}</span>
                      </div>
                      <h3
                        onClick={() => openQuickView(product)}
                        className="font-title-md text-title-md text-on-surface font-medium group-hover:text-primary transition-colors line-clamp-1 cursor-pointer"
                      >
                        {product.name}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-1">
                        <div className="flex text-[#C4A675]">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <span
                              key={i}
                              className="material-symbols-outlined text-[14px]"
                              style={{ fontVariationSettings: '"FILL" 1' }}
                            >
                              star
                            </span>
                          ))}
                        </div>
                        <span className="font-body-sm text-body-sm text-outline">
                          ({product.reviewCount})
                        </span>
                      </div>
                    </div>

                    <div className="pt-2">
                      <div className="flex items-baseline gap-2 mb-3">
                        <span className="font-title-md text-title-md font-bold text-primary tabular-nums">
                          {formatVND(product.price)}
                        </span>
                        {product.originalPrice && (
                          <span className="font-body-sm text-body-sm text-outline line-through tabular-nums">
                            {formatVND(product.originalPrice)}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => addToCart(product)}
                        className="w-full py-2.5 px-space-sm bg-surface-container-low hover:bg-primary hover:text-on-primary text-primary font-label-md text-label-md rounded transition-all duration-200 flex items-center justify-center gap-1.5 group-hover:bg-primary group-hover:text-on-primary font-medium"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          shopping_bag
                        </span>
                        <span>Thêm vào giỏ</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination & View All */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-1.5">
              {Array.from({ length: totalPages }).map((_, idx) => {
                const pNum = idx + 1;
                return (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => setPage(pNum)}
                    className={`w-8 h-8 rounded font-body-sm font-medium flex items-center justify-center transition-colors ${
                      currentPage === pNum
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container-lowest text-on-surface hover:bg-surface-container"
                    }`}
                  >
                    {pNum}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => navigate("products")}
              className="px-6 py-2.5 border border-primary text-primary hover:bg-primary hover:text-on-primary rounded font-label-md text-label-md font-semibold transition-colors flex items-center gap-2"
            >
              <span>Xem tất cả {products.length} thiết kế</span>
              <span className="material-symbols-outlined text-[18px]">
                arrow_forward
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* 4. Dark Editorial Craftsmanship Section (#154539) */}
      <section className="w-full bg-primary text-on-primary py-space-xl overflow-hidden">
        <div className="max-w-[1440px] mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop grid grid-cols-1 lg:grid-cols-12 gap-gutter-desktop items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full text-primary-fixed font-caption text-caption uppercase tracking-widest font-semibold">
              <span className="material-symbols-outlined text-[14px]">
                auto_awesome
              </span>
              <span>Di sản Atelier K&amp;M</span>
            </div>
            <h2 className="font-display text-[30px] sm:text-headline-lg font-light uppercase tracking-tight leading-tight">
              PHONG CÁCH THỜI TRANG ĐẲNG CẤP &amp; BỀN VỮNG
            </h2>
            <p className="font-body-lg text-body-lg text-primary-fixed/85 leading-relaxed">
              Mỗi thiết kế tại K&amp;M Fashion là kết tinh của hơn 18 giờ cắt
              rập và hoàn thiện thủ công. Chúng tôi tôn trọng sự tự nhiên của
              từng thớ vải Linen, Lụa tơ tằm Bảo Lộc để mang lại vẻ đẹp thanh
              lịch trường tồn theo thời gian.
            </p>
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-lg bg-white/5 border border-white/10">
                <div className="font-headline-md text-headline-md font-bold text-tertiary-fixed">
                  100%
                </div>
                <div className="font-body-sm text-body-sm text-primary-fixed/80 mt-1">
                  Chất liệu tự nhiên thân thiện làn da
                </div>
              </div>
              <div className="p-4 rounded-lg bg-white/5 border border-white/10">
                <div className="font-headline-md text-headline-md font-bold text-tertiary-fixed">
                  50 chiếc
                </div>
                <div className="font-body-sm text-body-sm text-primary-fixed/80 mt-1">
                  Giới hạn sản xuất mỗi mẫu thiết kế
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={openLookbookModal}
                className="px-6 py-3 bg-tertiary-fixed text-on-tertiary-fixed hover:bg-tertiary-fixed-dim font-label-md text-label-md font-bold rounded transition-colors flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">
                  auto_stories
                </span>
                <span>Mở Lookbook 2025</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  openStylist(
                    "Tôi muốn tìm hiểu chất liệu tự nhiên và gợi ý phối đồ K&M Fashion"
                  )
                }
                className="px-5 py-3 border border-white/30 hover:bg-white/10 text-on-primary font-label-md text-label-md font-semibold rounded transition-colors flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">
                  auto_awesome
                </span>
                <span>Hỏi Stylist AI</span>
              </button>
            </div>
          </div>

          {/* Duo Overlapping 3:4 Editorial Photos */}
          <div className="lg:col-span-6 relative grid grid-cols-2 gap-4 items-center">
            <div className="rounded-xl overflow-hidden shadow-2xl aspect-[3/4] translate-y-4">
              <SafeImage
                src={HERO_SLIDES[1].image}
                alt="K&M Bespoke Tailoring"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="rounded-xl overflow-hidden shadow-2xl aspect-[3/4] -translate-y-4">
              <SafeImage
                src={HERO_SLIDES[2].image}
                alt="Natural Luxury Fabrics"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
