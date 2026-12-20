import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { useStore } from "../../context/StoreContext";
import { formatVND } from "../../utils/format";
import { Product, ProductCategoryKey } from "../../types";
import { api, ProductPage } from "../../api";
import { SafeImage } from "../common/SafeImage";

const SIZE_OPTIONS = ["XS", "S", "M", "L", "XL"];

const COLOR_SWATCHES = [
  { name: "Xanh rêu", hex: "#2F5D50", matchText: "Xanh" },
  { name: "Be kem", hex: "#E8E2D5", matchText: "Be" },
  { name: "Đen nhung", hex: "#1A1A1A", matchText: "Đen" },
  { name: "Trắng ngà", hex: "#F4F1EA", matchText: "Trắng" },
  { name: "Nâu đất", hex: "#755940", matchText: "Nâu" },
];

const MAX_PRICE = 3500000;
const SORT_KEYS = ["newest", "price-asc", "price-desc", "rating", "bestseller"];
const PAGE_SIZES = [8, 16, 24];

export const ProductListView: React.FC = () => {
  const {
    products,
    searchQuery,
    setSearchQuery,
    navigate,
    addToCart,
    openQuickView,
    openProductPage,
    wishlist,
    toggleWishlist,
    showToast,
    categories,
    collections,
  } = useStore();
  const CATEGORY_OPTIONS: Array<{ key: "all" | ProductCategoryKey; label: string }> = [
    { key: "all", label: "Tất cả sản phẩm" },
    ...categories,
  ];

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Mọi điều kiện lọc nằm trên URL để chia sẻ được link và dùng được nút Back
  const [params, setParams] = useSearchParams();
  const num = (key: string, fallback: number) => {
    const n = Number(params.get(key));
    return params.get(key) && Number.isFinite(n) && n >= 0 ? n : fallback;
  };
  const selectedCategory = CATEGORY_OPTIONS.find((c) => c.key === params.get("category"))?.key || "all";
  const minPrice = num("min", 0);
  const maxPrice = num("max", MAX_PRICE);
  const selectedSizes = (params.get("size") || "").split(",").filter(Boolean);
  const selectedColor =
    COLOR_SWATCHES.find((c) => c.matchText.toLowerCase() === params.get("color"))?.name || null;
  const selectedCollection = collections.find((c) => c.category === params.get("collection")) || null;
  const sortBy = SORT_KEYS.find((k) => k === params.get("sort")) || "newest";
  const pageSize = PAGE_SIZES.find((n) => n === num("limit", 8)) || 8;

  /** Đổi điều kiện lọc; giá trị null là bỏ khỏi URL. Đổi bộ lọc thì về trang 1. */
  const updateParams = (patch: Record<string, string | number | null>, replace = false) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (!("page" in patch)) next.delete("page");
        for (const [k, v] of Object.entries(patch)) {
          if (v === null || v === "") next.delete(k);
          else next.set(k, String(v));
        }
        return next;
      },
      { replace }
    );
  };
  const setCategory = (key: string) => updateParams({ category: key === "all" ? null : key });
  // Ô giá giữ giá trị đang gõ, ngừng gõ 300ms mới đưa lên URL
  const [priceDraft, setPriceDraft] = useState({ min: minPrice, max: maxPrice });
  useEffect(() => setPriceDraft({ min: minPrice, max: maxPrice }), [minPrice, maxPrice]);
  useEffect(() => {
    if (priceDraft.min === minPrice && priceDraft.max === maxPrice) return;
    const timer = setTimeout(
      () =>
        updateParams(
          { min: priceDraft.min > 0 ? priceDraft.min : null, max: priceDraft.max === MAX_PRICE ? null : priceDraft.max },
          true
        ),
      300
    );
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [priceDraft]);
  const setMinPrice = (min: number) => setPriceDraft((d) => ({ ...d, min }));
  const setMaxPrice = (max: number) => setPriceDraft((d) => ({ ...d, max }));
  const setSizes = (sizes: string[]) => updateParams({ size: sizes.join(",") });
  const setColor = (name: string | null) =>
    updateParams({ color: COLOR_SWATCHES.find((c) => c.name === name)?.matchText.toLowerCase() || null });
  const setPage = (n: number) => {
    updateParams({ page: n > 1 ? n : null });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const activeProducts = useMemo(
    () => products.filter((p) => p.active),
    [products]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: activeProducts.length };
    for (const p of activeProducts) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  }, [activeProducts]);

  // Lọc, sắp xếp, phân trang ở server (GET /api/products)
  const query = params.toString();
  const [result, setResult] = useState<ProductPage | null>(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      api
        .listProducts(query, ctrl.signal)
        .then((r) => {
          setResult(r);
          setLoadError("");
        })
        .catch((err) => {
          if (ctrl.signal.aborted) return;
          setLoadError(err instanceof Error ? err.message : "Không tải được danh sách sản phẩm.");
        });
    }, 120);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query, products]);

  const paginated: Product[] = result?.items || [];
  const total = result?.total ?? 0;
  const totalPages = result?.totalPages ?? 1;
  const safePage = result?.page ?? 1;

  const toggleSize = (sz: string) =>
    setSizes(selectedSizes.includes(sz) ? selectedSizes.filter((s) => s !== sz) : [...selectedSizes, sz]);

  const resetAllFilters = () => {
    setSearchQuery("");
    setParams({});
    showToast("Đã đặt lại toàn bộ tiêu chí lọc.", "info");
  };

  const hasActiveFilters =
    selectedCategory !== "all" ||
    selectedCollection !== null ||
    minPrice > 0 ||
    maxPrice !== MAX_PRICE ||
    selectedSizes.length > 0 ||
    selectedColor !== null ||
    searchQuery.trim() !== "";

  return (
    <div className="flex flex-col w-full">
      {/* Top Breadcrumb & Season Ticker */}
      <section className="w-full bg-surface-container-low px-margin-mobile md:px-margin lg:px-margin-desktop py-space-md">
        <div className="max-w-[1440px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-space-sm">
          <nav className="flex items-center gap-space-xs font-body-sm text-body-sm text-on-surface-variant">
            <button
              type="button"
              onClick={() => navigate("home")}
              className="hover:text-primary transition-colors flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">home</span>
              Trang chủ
            </button>
            <span className="text-outline-variant font-light">/</span>
            <span className="text-primary font-medium">Danh sách sản phẩm</span>
          </nav>

          <div className="flex items-center gap-space-sm text-caption font-caption tracking-widest uppercase text-secondary">
            <span>Tất cả sản phẩm</span>
          </div>
        </div>
      </section>

      {/* Page Title */}
      <section className="w-full px-margin-mobile md:px-margin lg:px-margin-desktop pt-space-xl pb-space-lg max-w-[1440px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-md">
          <div>
            <span className="font-label-sm text-label-sm uppercase tracking-widest text-secondary block mb-space-xs">
              CỬA HÀNG TRỰC TUYẾN • K&amp;M
            </span>
            <h1 className="font-display text-display text-primary tracking-tight font-light">
              Tuyển Tập Thiết Kế
            </h1>
          </div>
          <p className="max-w-md font-body-md text-body-md text-on-surface-variant text-left md:text-right">
            Được gia công thủ công tại xưởng may đo với các chất liệu tự nhiên:
            Linen thuần, Tơ tằm thượng hạng và Wool pha sợi tơ.
          </p>
        </div>
      </section>

      {/* Main 2-Column Layout */}
      <section className="w-full px-margin-mobile md:px-margin lg:px-margin-desktop pb-space-xl max-w-[1440px] mx-auto">
        <div className="flex flex-col lg:flex-row gap-gutter-desktop items-start">
          {/* LEFT SIDEBAR: 288px */}
          <aside className="w-full lg:w-[288px] shrink-0 space-y-space-md">
            <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm space-y-space-lg border border-outline-variant/15">
              <div className="flex items-center justify-between pb-space-xs">
                <div className="flex items-center gap-space-xs text-primary">
                  <span className="material-symbols-outlined text-[20px]">
                    tune
                  </span>
                  <span className="font-title-md text-title-md font-semibold tracking-wide">
                    Bộ Lọc Thiết Kế
                  </span>
                </div>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="font-label-sm text-label-sm text-outline hover:text-primary transition-colors uppercase tracking-wider underline"
                >
                  Xóa tất cả
                </button>
              </div>

              {/* Categories */}
              <div className="space-y-space-sm">
                <span className="font-label-md text-label-md text-on-surface uppercase tracking-wider block">
                  Danh mục
                </span>
                <div className="space-y-1 pt-1">
                  {CATEGORY_OPTIONS.map((cat) => {
                    const active = selectedCategory === cat.key;
                    const count = categoryCounts[cat.key] || 0;
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => {
                          setCategory(cat.key);
                        }}
                        className={`w-full flex items-center justify-between p-2 rounded-lg transition-colors text-left ${
                          active
                            ? "bg-surface-container-low text-primary font-medium"
                            : "hover:bg-surface-container-low text-on-surface-variant"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-4 h-4 rounded-sm flex items-center justify-center ${
                              active
                                ? "bg-primary text-on-primary"
                                : "bg-surface-container-highest"
                            }`}
                          >
                            {active && (
                              <span className="material-symbols-outlined text-[12px] font-bold">
                                check
                              </span>
                            )}
                          </span>
                          <span className="font-body-md text-body-md">
                            {cat.label}
                          </span>
                        </div>
                        <span className="font-caption text-caption bg-surface-container-lowest px-2 py-0.5 rounded text-on-surface-variant font-semibold">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="h-px bg-surface-container-high w-full" />

              {/* Price Range */}
              <div className="space-y-space-sm">
                <div className="flex items-center justify-between">
                  <span className="font-label-md text-label-md text-on-surface uppercase tracking-wider">
                    Khoảng Giá (VNĐ)
                  </span>
                  <span className="font-caption text-caption text-secondary font-medium">
                    0đ – {priceDraft.max.toLocaleString("vi-VN")}đ
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={3500000}
                  step={50000}
                  value={priceDraft.max}
                  onChange={(e) => {
                    setMaxPrice(Number(e.target.value));
                  }}
                  className="w-full accent-primary cursor-pointer"
                />
                <div className="grid grid-cols-2 gap-space-xs pt-1">
                  <div className="bg-surface-container-low rounded p-2 flex flex-col">
                    <span className="font-caption text-caption text-outline">
                      Từ
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={priceDraft.max}
                      step={50000}
                      value={priceDraft.min}
                      onChange={(e) => {
                        setMinPrice(Number(e.target.value) || 0);
                      }}
                      className="bg-transparent text-body-sm font-medium text-on-surface outline-none w-full tabular-nums"
                    />
                  </div>
                  <div className="bg-surface-container-low rounded p-2 flex flex-col">
                    <span className="font-caption text-caption text-outline">
                      Đến
                    </span>
                    <input
                      type="number"
                      min={priceDraft.min}
                      max={5000000}
                      step={50000}
                      value={priceDraft.max}
                      onChange={(e) => {
                        setMaxPrice(Number(e.target.value) || MAX_PRICE);
                      }}
                      className="bg-transparent text-body-sm font-medium text-on-surface outline-none w-full tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div className="h-px bg-surface-container-high w-full" />

              {/* Size Tags */}
              <div className="space-y-space-sm">
                <span className="font-label-md text-label-md text-on-surface uppercase tracking-wider block">
                  Kích Thước
                </span>
                <div className="flex flex-wrap gap-2">
                  {SIZE_OPTIONS.map((sz) => {
                    const active = selectedSizes.includes(sz);
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => toggleSize(sz)}
                        className={`px-3 py-1.5 text-body-sm rounded transition-colors ${
                          active
                            ? "bg-primary text-on-primary font-medium"
                            : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="h-px bg-surface-container-high w-full" />

              {/* Color Swatches */}
              <div className="space-y-space-sm">
                <span className="font-label-md text-label-md text-on-surface uppercase tracking-wider block">
                  Màu Sắc May Đo
                </span>
                <div className="flex items-center gap-3">
                  {COLOR_SWATCHES.map((swatch) => {
                    const active = selectedColor === swatch.name;
                    return (
                      <button
                        key={swatch.name}
                        type="button"
                        title={swatch.name}
                        onClick={() => {
                          setColor(active ? null : swatch.name);
                        }}
                        style={{ backgroundColor: swatch.hex }}
                        className={`w-7 h-7 rounded-full flex items-center justify-center shadow-sm border border-outline-variant/40 transition-transform hover:scale-105 ${
                          active ? "ring-2 ring-primary ring-offset-2" : ""
                        }`}
                      >
                        {active && (
                          <span
                            className={`material-symbols-outlined text-[14px] ${
                              swatch.hex === "#F4F1EA" ||
                              swatch.hex === "#E8E2D5"
                                ? "text-primary"
                                : "text-white"
                            }`}
                          >
                            check
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-space-xs pt-2">
                <button
                  type="button"
                  onClick={() =>
                    showToast(
                      `Đang hiển thị ${total} thiết kế phù hợp.`,
                      "info"
                    )
                  }
                  className="w-full py-2.5 px-space-md bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md rounded shadow-sm transition-colors flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    filter_alt
                  </span>
                  <span>Áp dụng bộ lọc ({total})</span>
                </button>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="w-full py-2.5 px-space-md bg-surface-container-low hover:bg-surface-container text-on-surface-variant font-label-md text-label-md rounded transition-colors text-center"
                >
                  Đặt lại mặc định
                </button>
              </div>
            </div>
          </aside>

          {/* RIGHT COLUMN: Product Grid */}
          <div className="flex-1 w-full flex flex-col space-y-space-lg">
            {/* Control Bar */}
            <div className="w-full bg-surface-container-lowest p-space-md rounded-xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-space-md">
              <div className="flex items-center gap-space-sm">
                <span className="font-body-md text-body-md text-on-surface">
                  Hiển thị{" "}
                  <span className="font-semibold text-primary">
                    {paginated.length}
                  </span>{" "}
                  trong số{" "}
                  <span className="font-semibold">
                    {total}
                  </span>{" "}
                  thiết kế
                </span>
              </div>

              <div className="flex items-center gap-space-sm self-end sm:self-auto">
                <span className="font-body-sm text-body-sm text-on-surface-variant whitespace-nowrap">
                  Sắp xếp theo:
                </span>
                <div className="relative inline-block">
                  <select
                    value={sortBy}
                    onChange={(e) =>
                      updateParams({ sort: e.target.value === "newest" ? null : e.target.value })
                    }
                    className="appearance-none bg-surface-container-low hover:bg-surface-container text-on-surface font-body-sm text-body-sm py-2 pl-3.5 pr-9 rounded border-0 outline-none cursor-pointer focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary"
                  >
                    <option value="newest">Mới nhất</option>
                    <option value="price-asc">Giá thấp đến cao</option>
                    <option value="price-desc">Giá cao đến thấp</option>
                    <option value="rating">Đánh giá cao nhất</option>
                    <option value="bestseller">Bán chạy nhất</option>
                  </select>
                  <span className="material-symbols-outlined text-outline pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[18px]">
                    unfold_more
                  </span>
                </div>

                <div className="hidden sm:flex items-center bg-surface-container-low rounded p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    className={`p-1 rounded transition-colors ${
                      viewMode === "grid"
                        ? "bg-surface-container-lowest text-primary shadow-xs"
                        : "text-outline hover:text-on-surface"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      grid_view
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    className={`p-1 rounded transition-colors ${
                      viewMode === "list"
                        ? "bg-surface-container-lowest text-primary shadow-xs"
                        : "text-outline hover:text-on-surface"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      view_list
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Active Filter Chips */}
            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-caption text-caption uppercase text-outline tracking-wider mr-1">
                  Đang lọc:
                </span>
                {searchQuery.trim() && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface-container-high text-primary font-body-sm text-body-sm">
                    Từ khóa: &ldquo;{searchQuery}&rdquo;
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="hover:text-error flex items-center"
                    >
                      <span className="material-symbols-outlined text-[14px]">
                        close
                      </span>
                    </button>
                  </span>
                )}
                {selectedCollection && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface-container-high text-primary font-body-sm text-body-sm">
                    Bộ sưu tập: {selectedCollection.title}
                    <button
                      type="button"
                      onClick={() => updateParams({ collection: null })}
                      className="hover:text-error flex items-center"
                    >
                      <span className="material-symbols-outlined text-[14px]">
                        close
                      </span>
                    </button>
                  </span>
                )}
                {selectedCategory !== "all" && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface-container-high text-primary font-body-sm text-body-sm">
                    Danh mục:{" "}
                    {
                      CATEGORY_OPTIONS.find((c) => c.key === selectedCategory)
                        ?.label
                    }
                    <button
                      type="button"
                      onClick={() => setCategory("all")}
                      className="hover:text-error flex items-center"
                    >
                      <span className="material-symbols-outlined text-[14px]">
                        close
                      </span>
                    </button>
                  </span>
                )}
                {selectedSizes.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface-container-high text-primary font-body-sm text-body-sm">
                    Size: {selectedSizes.join(", ")}
                    <button
                      type="button"
                      onClick={() => setSizes([])}
                      className="hover:text-error flex items-center"
                    >
                      <span className="material-symbols-outlined text-[14px]">
                        close
                      </span>
                    </button>
                  </span>
                )}
                {selectedColor && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface-container-high text-primary font-body-sm text-body-sm">
                    Màu: {selectedColor}
                    <button
                      type="button"
                      onClick={() => setColor(null)}
                      className="hover:text-error flex items-center"
                    >
                      <span className="material-symbols-outlined text-[14px]">
                        close
                      </span>
                    </button>
                  </span>
                )}
                {(minPrice > 0 || maxPrice !== MAX_PRICE) && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface-container-high text-primary font-body-sm text-body-sm">
                    Giá: {Math.round(minPrice / 1000)}k –{" "}
                    {Math.round(maxPrice / 1000)}k
                    <button
                      type="button"
                      onClick={() => {
                        updateParams({ min: null, max: null });
                      }}
                      className="hover:text-error flex items-center"
                    >
                      <span className="material-symbols-outlined text-[14px]">
                        close
                      </span>
                    </button>
                  </span>
                )}
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="font-caption text-caption text-secondary hover:underline ml-1"
                >
                  Xóa bộ lọc nhanh
                </button>
              </div>
            )}

            {/* Empty State or Product Grid/List */}
            {loadError ? (
              <p role="alert" className="p-space-xl text-center text-error bg-surface-container-lowest rounded-xl">{loadError}</p>
            ) : !result ? (
              <p className="p-space-xl text-center text-on-surface-variant">Đang tải sản phẩm…</p>
            ) : paginated.length === 0 ? (
              <div className="w-full bg-surface-container-lowest p-space-xl rounded-xl shadow-sm flex flex-col items-center justify-center text-center space-y-space-md">
                <div className="w-20 h-20 rounded-full bg-surface-container-low flex items-center justify-center text-outline">
                  <span className="material-symbols-outlined text-[36px]">
                    search_off
                  </span>
                </div>
                <div className="space-y-1">
                  <h4 className="font-title-md text-title-md text-on-surface font-medium">
                    Không tìm thấy thiết kế phù hợp
                  </h4>
                  <p className="font-body-sm text-body-sm text-outline max-w-sm">
                    Không có sản phẩm nào khớp với các tiêu chí bộ lọc đã chọn.
                    Hãy thử điều chỉnh khoảng giá hoặc bỏ bớt các bộ lọc.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-space-lg py-2 bg-primary text-on-primary font-label-md text-label-md rounded shadow-sm hover:bg-primary-container transition-colors"
                >
                  Xóa toàn bộ bộ lọc
                </button>
              </div>
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-gutter">
                {paginated.map((product) => {
                  const isFav = wishlist.includes(product.id);
                  return (
                    <article
                      key={product.id}
                      className="group bg-surface-container-lowest rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between"
                    >
                      <div className="relative w-full aspect-[3/4] overflow-hidden bg-surface-container-low">
                        <SafeImage
                          src={product.image}
                          alt={product.name}
                          onClick={() => openQuickView(product)}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 cursor-pointer"
                        />
                        {product.badge && (
                          <span className="absolute top-3 left-3 bg-primary text-on-primary font-label-sm text-caption uppercase px-2 py-0.5 rounded tracking-wider shadow-xs">
                            {product.discountBadge || product.badge}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleWishlist(product.id)}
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
                      </div>
                      <div className="p-space-md flex flex-col flex-1 justify-between gap-space-sm">
                        <div>
                          <span className="font-caption text-caption uppercase text-outline tracking-wider block mb-1">
                            {product.categoryLabel}
                          </span>
                          <h3
                            onClick={() => openProductPage(product.id)}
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
                                  style={{ fontVariationSettings: i < Math.round(product.rating) ? '"FILL" 1' : '"FILL" 0' }}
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
                            <span className="font-title-md text-title-md font-semibold text-primary tabular-nums">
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
                            className="w-full py-2 px-space-sm bg-surface-container-low hover:bg-primary hover:text-on-primary text-primary font-label-md text-label-md rounded transition-all duration-200 flex items-center justify-center gap-1.5 group-hover:bg-primary group-hover:text-on-primary"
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
            ) : (
              <div className="flex flex-col gap-4">
                {paginated.map((product) => (
                  <article
                    key={product.id}
                    className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col sm:flex-row gap-4 items-center"
                  >
                    <SafeImage
                      src={product.image}
                      alt={product.name}
                      onClick={() => openQuickView(product)}
                      className="w-full sm:w-32 aspect-[3/4] rounded-lg object-cover shrink-0 cursor-pointer"
                    />
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="font-caption text-caption uppercase text-secondary font-semibold">
                          {product.categoryLabel}
                        </span>
                        <span className="font-caption text-caption text-outline">
                          SKU: {product.sku}
                        </span>
                      </div>
                      <h3
                        onClick={() => openProductPage(product.id)}
                        className="font-headline-sm text-headline-sm font-medium text-on-surface hover:text-primary cursor-pointer"
                      >
                        {product.name}
                      </h3>
                      <p className="font-body-sm text-body-sm text-on-surface-variant line-clamp-2">
                        {product.description}
                      </p>
                      <p className="font-caption text-caption text-outline">
                        Chất liệu: {product.material} • Size:{" "}
                        {product.sizes.join(", ")}
                      </p>
                    </div>
                    <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-3 shrink-0">
                      <div className="text-right">
                        <div className="font-headline-sm text-headline-sm font-bold text-primary tabular-nums">
                          {formatVND(product.price)}
                        </div>
                        {product.originalPrice && (
                          <div className="font-body-sm text-body-sm text-outline line-through tabular-nums">
                            {formatVND(product.originalPrice)}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => addToCart(product)}
                        className="px-4 py-2 bg-primary hover:bg-primary-container text-on-primary rounded font-label-md text-label-md flex items-center gap-1.5"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          shopping_bag
                        </span>
                        <span>Thêm vào giỏ</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Pagination Footer */}
            <div className="w-full bg-surface-container-lowest p-space-md rounded-xl shadow-sm flex flex-col sm:flex-row items-center justify-between gap-space-md mt-space-md">
              <div className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-2">
                <span>
                  Hiển thị trang{" "}
                  <strong className="text-on-surface">{safePage}</strong> trên{" "}
                  <strong className="text-on-surface">{totalPages}</strong> trang
                </span>
                <span className="text-outline">•</span>
                <span>Tổng cộng {total} kết quả</span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage(Math.max(1, safePage - 1))}
                  className="w-8 h-8 rounded flex items-center justify-center text-on-surface bg-surface-container-low hover:bg-surface-container disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    chevron_left
                  </span>
                </button>
                {Array.from({ length: totalPages }).map((_, idx) => {
                  const pNum = idx + 1;
                  return (
                    <button
                      key={pNum}
                      type="button"
                      onClick={() => setPage(pNum)}
                      className={`w-8 h-8 rounded font-body-sm font-medium flex items-center justify-center transition-colors ${
                        safePage === pNum
                          ? "bg-primary text-on-primary shadow-xs"
                          : "bg-surface-container-low hover:bg-surface-container text-on-surface"
                      }`}
                    >
                      {pNum}
                    </button>
                  );
                })}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage(Math.min(totalPages, safePage + 1))}
                  className="w-8 h-8 rounded flex items-center justify-center text-on-surface bg-surface-container-low hover:bg-surface-container disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    chevron_right
                  </span>
                </button>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    updateParams({ limit: e.target.value === "8" ? null : e.target.value });
                  }}
                  className="ml-2 bg-surface-container-low hover:bg-surface-container text-on-surface font-body-sm py-1.5 px-2.5 rounded outline-none cursor-pointer"
                >
                  <option value={8}>8 / trang</option>
                  <option value={16}>16 / trang</option>
                  <option value={24}>24 / trang</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Service Commitments Section */}
      <section className="w-full bg-surface-container-low py-space-xl border-t border-outline-variant/30">
        <div className="max-w-[1440px] mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
            <div className="bg-surface-container-lowest p-space-lg rounded-xl border border-outline-variant/30 flex items-start gap-space-md shadow-xs">
              <div className="w-12 h-12 rounded-lg bg-surface-container-low flex items-center justify-center shrink-0 text-primary">
                <span className="material-symbols-outlined text-[28px]">
                  inventory_2
                </span>
              </div>
              <div>
                <h4 className="font-title-md text-title-md text-primary font-bold mb-1">
                  Đóng gói hộp quà cao cấp K&amp;M
                </h4>
                <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                  Từng thiết kế được bảo quản tinh tế với hộp đựng cứng cáp,
                  giấy nến thơm và thắt ruy băng trang nhã.
                </p>
              </div>
            </div>
            <div className="bg-surface-container-lowest p-space-lg rounded-xl border border-outline-variant/30 flex items-start gap-space-md shadow-xs">
              <div className="w-12 h-12 rounded-lg bg-surface-container-low flex items-center justify-center shrink-0 text-primary">
                <span className="material-symbols-outlined text-[28px]">
                  verified_user
                </span>
              </div>
              <div>
                <h4 className="font-title-md text-title-md text-primary font-bold mb-1">
                  Đổi hàng trong vòng 7 ngày
                </h4>
                <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                  Đổi size hoặc mẫu linh hoạt trên toàn quốc. Đội ngũ chuyên
                  viên tư vấn K&amp;M luôn sẵn sàng hỗ trợ quý khách.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
