import React, { useState } from "react";
import { useStore } from "../../context/StoreContext";
import { SafeImage } from "../common/SafeImage";
import type { CollectionTag } from "../../types";

type CollectionFilter = "all" | CollectionTag;

export const CollectionsView: React.FC = () => {
  const {
    navigate,
    products,
    collections: COLLECTIONS_DATA,
  } = useStore();

  const [activeTab, setActiveTab] = useState<CollectionFilter>("all");

  const filteredCollections =
    activeTab === "all"
      ? COLLECTIONS_DATA
      : COLLECTIONS_DATA.filter((c) => c.category === activeTab);

  const handleOpenCollectionProducts = (tag: CollectionTag) => navigate("products", { collection: tag });

  const tabs: Array<{ key: CollectionFilter; label: string }> = [
    { key: "all", label: "Tất cả bộ sưu tập" },
    ...COLLECTIONS_DATA.map((c) => ({ key: c.category, label: `${c.seasonBadge} (${c.title})` })),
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
                Bộ sưu tập
              </div>
              <h1 className="font-display text-display-mobile md:text-display text-primary tracking-tight font-light uppercase">
                Bộ Sưu Tập &amp; Lookbook
              </h1>
              <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl leading-relaxed">
                Khám phá các câu chuyện phong cách qua từng mùa và dấu ấn thiết kế tinh hoa của K&amp;M Fashion — nơi phom dáng may đo chuẩn mực gặp gỡ chất liệu dệt tự nhiên thanh tao.
              </p>
            </div>

            <div className="flex items-center gap-4 text-body-sm font-body-sm text-outline self-start lg:self-end">
              <span className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] text-primary">auto_stories</span>
                <span>{COLLECTIONS_DATA.length} Bộ Sưu Tập</span>
              </span>
              <span className="w-1 h-1 rounded-full bg-outline-variant" />
              <span>{products.length} Mẫu Thiết Kế</span>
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
                      onClick={() => handleOpenCollectionProducts(col.category)}
                      className="font-label-md text-[12px] text-primary font-semibold flex items-center gap-0.5 group-hover:gap-1 transition-all"
                    >
                      <span>Xem sản phẩm</span>
                      <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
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
