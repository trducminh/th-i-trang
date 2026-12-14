import React, { useState } from "react";
import { formatVND } from "../../utils/format";
import { useStore } from "../../context/StoreContext";
import { SafeImage } from "../common/SafeImage";

type CollectionFilter = "all" | "ss25" | "fw24" | "capsule" | "evening";

export const CollectionsView: React.FC = () => {
  const {
    navigate,
    addLookSetToCart,
    products,
    openQuickView,
    showToast,
    openStylist,
    collections: COLLECTIONS_DATA,
    lookSets: LOOK_SETS,
  } = useStore();

  const [activeTab, setActiveTab] = useState<CollectionFilter>("all");
  const [activeLookIdx, setActiveLookIdx] = useState(0);
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null);
  const [lookSizes, setLookSizes] = useState<Record<string, string>>({});

  const sizesInStock = (productId: string) => {
    const p = products.find((x) => x.id === productId);
    return p ? p.sizes.filter((s) => p.variants.some((v) => v.size === s && v.stock > 0)) : [];
  };
  const chosenSize = (itemId: string, productId: string) => {
    const avail = sizesInStock(productId);
    const picked = lookSizes[itemId];
    if (picked && avail.includes(picked)) return picked;
    return avail.includes("M") ? "M" : avail[0] || "";
  };

  const filteredCollections =
    activeTab === "all"
      ? COLLECTIONS_DATA
      : COLLECTIONS_DATA.filter((c) => c.category === activeTab);

  const activeLook = LOOK_SETS[activeLookIdx] || LOOK_SETS[0];

  const handleOpenCollectionProducts = (title: string, designCount: number) => {
    showToast(`Đang hiển thị các mẫu thuộc BST ${title} (${designCount} thiết kế)`, "info");
    navigate("products");
  };

  const handleHighlightItem = (itemId: string) => {
    setHighlightedItemId(itemId);
    const el = document.getElementById(itemId);
    el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const handleQuickViewItem = (productId: string) => {
    const matched = products.find((p) => p.id === productId);
    if (matched) {
      openQuickView(matched);
    }
  };

  const tabs: Array<{ key: CollectionFilter; label: string }> = [
    { key: "all", label: "Tất cả bộ sưu tập" },
    { key: "ss25", label: "Xuân Hè 2025 (Urban Botanical)" },
    { key: "fw24", label: "Thu Đông 2024 (Timeless Heritage)" },
    { key: "capsule", label: "Capsule (Office Minimalist)" },
    { key: "evening", label: "Dạ tiệc & Lễ hội (Atelier Evening)" },
  ];

  return (
    <div className="flex flex-col w-full">
      {/* Top Editorial Header & Breadcrumb */}
      <section className="w-full bg-surface-container-lowest pt-6 pb-8">
        <div className="max-w-[1440px] mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop">
          <nav className="flex items-center gap-space-xs text-caption font-caption uppercase tracking-wider text-outline mb-4">
            <button
              type="button"
              onClick={() => navigate("home")}
              className="hover:text-primary transition-colors"
            >
              Trang chủ
            </button>
            <span className="material-symbols-outlined text-[12px]">chevron_right</span>
            <span className="text-primary font-semibold">Bộ sưu tập &amp; Lookbook</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
            <div className="max-w-3xl space-y-2">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-surface-container text-primary font-caption text-caption rounded-full uppercase tracking-widest font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                Lưu Trữ Sáng Tạo &amp; Phom Dáng Atelier
              </div>
              <h1 className="font-display text-display-mobile md:text-display text-primary tracking-tight font-light uppercase">
                Bộ Sưu Tập &amp; Lookbook 2025
              </h1>
              <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl leading-relaxed">
                Khám phá các câu chuyện phong cách qua từng mùa và dấu ấn thiết kế tinh hoa của K&amp;M Fashion — nơi phom dáng may đo chuẩn mực gặp gỡ chất liệu dệt tự nhiên thanh tao.
              </p>
            </div>

            <div className="flex items-center gap-4 text-body-sm font-body-sm text-outline self-start lg:self-end">
              <span className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] text-primary">auto_stories</span>
                <span>4 Tuyển Tập Tiêu Điểm</span>
              </span>
              <span className="w-1 h-1 rounded-full bg-outline-variant" />
              <span>72 Mẫu Thiết Kế</span>
            </div>
          </div>
        </div>
      </section>

      {/* Collection Filter Tabs */}
      <section className="w-full bg-surface/95 py-space-md sticky top-[120px] z-30 backdrop-blur-md shadow-sm border-b border-outline-variant/20">
        <div className="max-w-[1440px] mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop">
          <div className="flex items-center justify-between gap-space-md overflow-x-auto pb-1 no-scrollbar">
            <div className="flex items-center gap-2 whitespace-nowrap">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`px-4 py-2 rounded-full font-label-md text-label-md transition-all ${
                      isActive
                        ? "bg-primary text-on-primary font-semibold shadow-sm"
                        : "font-medium text-on-surface-variant hover:text-primary hover:bg-surface-container"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <div className="hidden md:flex items-center gap-2 flex-shrink-0 text-body-sm font-body-sm text-outline">
              <span className="material-symbols-outlined text-[18px]">tune</span>
              <span>Hiển thị {filteredCollections.length} bộ sưu tập tiêu biểu</span>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Collection Grid */}
      <section className="w-full bg-surface py-space-xl" id="collection-gallery">
        <div className="max-w-[1440px] mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop space-y-space-xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredCollections.map((col) => (
              <article
                key={col.id}
                className="group flex flex-col bg-surface-container-lowest rounded-xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-500"
              >
                <div className="relative w-full aspect-[3/4] bg-surface-container-low overflow-hidden">
                  <SafeImage
                    src={col.image}
                    alt={col.title}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute top-3 left-3 flex flex-col gap-1 items-start">
                    <span
                      className={`px-2 py-0.5 font-label-sm text-[11px] uppercase tracking-wider rounded ${col.badgeColorClass}`}
                    >
                      {col.seasonBadge}
                    </span>
                    <span className="px-2 py-0.5 bg-surface-container-lowest/90 backdrop-blur-sm text-primary font-caption text-[10px] rounded font-semibold">
                      {col.designCount} Thiết kế
                    </span>
                  </div>

                  {/* Hover Swatch Overlay */}
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between p-2 bg-surface-container-lowest/90 backdrop-blur-md rounded opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="flex items-center gap-1 text-[11px] font-caption text-primary">
                      {col.swatches.map((hex, i) => (
                        <span
                          key={i}
                          className="w-2.5 h-2.5 rounded-full border border-outline-variant/40"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                      <span className="ml-1 text-on-surface-variant font-medium truncate">
                        {col.paletteLabel}
                      </span>
                    </div>
                    <span className="font-label-sm text-[10px] text-primary uppercase font-bold">
                      {col.shortCode}
                    </span>
                  </div>
                </div>

                <div className="p-3.5 flex flex-col flex-1 justify-between bg-surface-container-lowest">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-caption text-secondary uppercase tracking-wider font-semibold">
                        {col.tagLeft}
                      </span>
                      <span className="font-caption text-outline">{col.dateLabel}</span>
                    </div>
                    <h3 className="font-headline-sm text-[16px] leading-snug font-semibold text-on-surface group-hover:text-primary transition-colors">
                      {col.title}
                    </h3>
                    <p className="font-body-sm text-[12px] text-on-surface-variant line-clamp-2 leading-relaxed">
                      {col.description}
                    </p>
                  </div>

                  <div className="pt-2.5 mt-2.5 border-t border-surface-container flex items-center justify-between">
                    <span className="text-[11px] font-caption text-outline truncate max-w-[140px]">
                      {col.fabricNote}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenCollectionProducts(col.title, col.designCount)}
                      className="font-label-md text-[12px] text-primary font-semibold flex items-center gap-0.5 group-hover:gap-1 transition-all"
                    >
                      <span>Xem BST</span>
                      <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Curated Outfits / Mix & Match Lookbook Interactive Section */}
      <section className="w-full bg-surface-container-low py-space-xl" id="curated-looks">
        <div className="max-w-[1440px] mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop space-y-space-lg">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-md">
            <div className="space-y-2 max-w-2xl">
              <span className="font-caption text-caption uppercase text-primary font-bold tracking-[0.2em]">
                CURATED OUTFITS • TƯ VẤN STYLING
              </span>
              <h2 className="font-headline-lg text-headline-lg font-light text-on-surface tracking-tight">
                Gợi Ý Phối Đồ Hoàn Chỉnh (Mix &amp; Match)
              </h2>
              <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                Mỗi set đồ được Giám đốc Phong cách K&amp;M cân chỉnh tỉ lệ chuẩn xác từ phom áo, độ rủ của quần đến phụ kiện đi kèm. Quý khách có thể mua trọn bộ để sở hữu diện mạo hoàn hảo.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {LOOK_SETS.map((look, idx) => (
                <button
                  key={look.id}
                  type="button"
                  onClick={() => {
                    setActiveLookIdx(idx);
                    setHighlightedItemId(null);
                  }}
                  className={`px-4 py-1.5 rounded-full text-caption font-caption uppercase tracking-wider font-semibold transition-all ${
                    activeLookIdx === idx
                      ? "bg-primary text-on-primary shadow-sm"
                      : "bg-surface-container-lowest text-on-surface-variant hover:text-primary"
                  }`}
                >
                  {look.navLabel}
                </button>
              ))}
            </div>
          </div>

          {/* Curated Look Showcase Card */}
          <div className="bg-surface-container-lowest rounded-xl overflow-hidden shadow-lg p-space-md md:p-space-lg">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-desktop items-center">
              <div className="lg:col-span-6 relative rounded-lg overflow-hidden bg-surface-container aspect-[3/4]">
                <SafeImage
                  src={activeLook.mainImage}
                  alt={activeLook.title}
                  className="w-full h-full object-cover"
                />
                {/* Interactive Tag Hotspots */}
                {activeLook.items.map((item, idx) =>
                  item.hotspotStyle ? (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleHighlightItem(item.id)}
                      title={item.name}
                      style={{
                        top: item.hotspotStyle.top,
                        bottom: item.hotspotStyle.bottom,
                        left: item.hotspotStyle.left,
                      }}
                      className={`absolute w-7 h-7 rounded-full shadow-lg flex items-center justify-center hover:scale-110 transition-transform ${
                        highlightedItemId === item.id
                          ? "bg-primary text-on-primary ring-4 ring-primary-fixed"
                          : "bg-surface-container-lowest/90 text-primary"
                      }`}
                    >
                      {idx === 0 && (
                        <span className="w-2.5 h-2.5 rounded-full bg-primary animate-ping absolute" />
                      )}
                      <span className="material-symbols-outlined text-[16px]">add</span>
                    </button>
                  ) : null
                )}

                <div className="absolute bottom-4 left-4 bg-primary/90 backdrop-blur-md px-3 py-1.5 rounded text-on-primary font-caption text-caption uppercase tracking-wider flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px]">touch_app</span>
                  <span>{activeLook.lookTag}</span>
                </div>
              </div>

              <div className="lg:col-span-6 flex flex-col justify-between space-y-space-md">
                <div>
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span
                      className={`px-2.5 py-0.5 rounded font-caption text-caption uppercase tracking-wider font-bold ${activeLook.badgeClass}`}
                    >
                      {activeLook.badgeLabel}
                    </span>
                    <span className="font-caption text-caption text-outline">
                      {activeLook.occasion}
                    </span>
                  </div>
                  <h3 className="font-headline-md text-headline-md font-semibold text-on-surface">
                    {activeLook.title}
                  </h3>
                  <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed mt-1">
                    {activeLook.description}
                  </p>
                </div>

                {/* Items in Set List */}
                <div className="space-y-3">
                  <h4 className="font-title-md text-title-md font-semibold text-on-surface flex items-center justify-between flex-wrap gap-2">
                    <span>Các món đồ trong Set ({activeLook.items.length} sản phẩm):</span>
                  </h4>

                  {activeLook.items.map((item) => {
                    const isHighlighted = highlightedItemId === item.id;
                    return (
                      <div
                        key={item.id}
                        id={item.id}
                        onClick={() => handleQuickViewItem(item.productId)}
                        className={`p-3 rounded-lg flex items-center justify-between gap-3 transition-all cursor-pointer ${
                          isHighlighted
                            ? "bg-primary-fixed/40 ring-2 ring-primary shadow-sm"
                            : "bg-surface-container-low/60 hover:bg-surface-container"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-14 rounded bg-surface-container overflow-hidden flex-shrink-0">
                            <SafeImage
                              src={item.image}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <h5 className="font-label-md text-label-md font-bold text-on-surface truncate">
                              {item.indexLabel}
                            </h5>
                            <p className="font-caption text-caption text-on-surface-variant truncate">
                              {item.spec}
                            </p>
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <span className="font-title-md text-title-md font-bold text-primary block tabular-nums">
                            {formatVND(item.price)}
                          </span>
                          <span className="font-caption text-caption text-outline block">
                            {item.sizeNote}
                          </span>
                          {sizesInStock(item.productId).length > 0 ? (
                            <select
                              aria-label={`Chọn size cho ${item.name}`}
                              value={chosenSize(item.id, item.productId)}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => setLookSizes((prev) => ({ ...prev, [item.id]: e.target.value }))}
                              className="mt-1 text-xs border border-outline-variant rounded px-1 py-0.5 bg-surface-container-lowest"
                            >
                              {sizesInStock(item.productId).map((s) => (
                                <option key={s} value={s}>Size {s}</option>
                              ))}
                            </select>
                          ) : (
                            <span className="font-caption text-caption text-error block">Hết hàng</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Set Total & Full Buy CTA */}
                <div className="p-space-md rounded-lg bg-primary-container text-on-primary flex flex-col sm:flex-row items-center justify-between gap-space-md shadow-md">
                  <div>
                    <span className="font-caption text-caption text-primary-fixed uppercase tracking-wider block">
                      Ưu đãi khi mua trọn bộ Lookbook (-10%)
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className="font-headline-sm text-headline-sm font-bold text-on-primary tabular-nums">
                        {formatVND(activeLook.salePrice)}
                      </span>
                      <span className="font-body-sm text-body-sm text-primary-fixed-dim line-through tabular-nums">
                        {formatVND(activeLook.originalTotal)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      addLookSetToCart(
                        activeLook.id,
                        activeLook.title,
                        activeLook.items.map((i) => ({
                          productId: i.productId,
                          name: i.name,
                          price: i.price,
                          image: i.image,
                          size: chosenSize(i.id, i.productId),
                        })),
                        activeLook.salePrice
                      )
                    }
                    className="w-full sm:w-auto px-6 py-3 bg-surface-container-lowest hover:bg-surface-bright text-primary rounded font-label-md text-label-md font-bold transition-all shadow flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[20px] text-primary">
                      shopping_bag
                    </span>
                    <span>Thêm trọn bộ vào giỏ hàng</span>
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      openStylist(
                        `Tôi muốn tư vấn biến tấu set ${activeLook.title} cho dáng người và hoàn cảnh phù hợp.`
                      )
                    }
                    className="text-body-sm font-label-md text-primary hover:underline flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
                    <span>Hỏi Stylist AI cách phối biến tấu set này</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Atelier Philosophy Strip */}
      <section className="w-full bg-surface py-space-xl border-t border-outline-variant/20">
        <div className="max-w-[1440px] mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-xl bg-surface-container-lowest border border-outline-variant/20 space-y-2">
              <div className="w-10 h-10 rounded-lg bg-primary-fixed/40 text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]">straighten</span>
              </div>
              <h3 className="font-title-md text-title-md font-semibold text-on-surface">
                Chỉnh Sửa Theo Vóc Dáng
              </h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                Hỗ trợ tinh chỉnh vòng ngực, eo, hông và chiều dài gấu miễn phí tại xưởng K&amp;M để từng bộ trang phục ôm trọn phom dáng riêng biệt.
              </p>
            </div>
            <div className="p-6 rounded-xl bg-surface-container-lowest border border-outline-variant/20 space-y-2">
              <div className="w-10 h-10 rounded-lg bg-secondary-fixed/50 text-secondary flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]">eco</span>
              </div>
              <h3 className="font-title-md text-title-md font-semibold text-on-surface">
                Vải Dệt Sinh Thái 100%
              </h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                Sử dụng 100% linen Pháp, lụa tơ tằm Bảo Lộc và len lông cừu Ý được nhuộm màu thực vật thân thiện với làn da nhạy cảm.
              </p>
            </div>
            <div className="p-6 rounded-xl bg-surface-container-lowest border border-outline-variant/20 space-y-2">
              <div className="w-10 h-10 rounded-lg bg-tertiary-fixed/50 text-tertiary flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]">diamond</span>
              </div>
              <h3 className="font-title-md text-title-md font-semibold text-on-surface">
                Số Lượng Giới Hạn
              </h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                Mỗi thiết kế thuộc dòng Atelier Evening và Limited chỉ phát hành dưới 50 sản phẩm đánh số thứ tự bảo chứng độc bản.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
