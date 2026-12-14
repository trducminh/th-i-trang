import React, { useEffect, useState } from "react";
import { useStore } from "../../context/StoreContext";
import { formatVND } from "../../utils/format";
import { SafeImage } from "../common/SafeImage";
import { ProductPurchase } from "./ProductPurchase";
import { ProductReviews } from "./ProductReviews";

export const ProductDetailView: React.FC = () => {
  const { products, routeProductId, navigate, openProductPage, wishlist, toggleWishlist } = useStore();
  const [imageIndex, setImageIndex] = useState(0);
  const product = products.find((p) => p.id === routeProductId && p.active);

  useEffect(() => setImageIndex(0), [routeProductId]);

  useEffect(() => {
    if (!product) return;
    const previous = document.title;
    document.title = `${product.name} - K&M Fashion`;
    return () => {
      document.title = previous;
    };
  }, [product?.name]);

  if (!product) {
    return (
      <section className="py-24 px-6 text-center space-y-4">
        <h1 className="font-headline-lg text-headline-lg text-primary">Không tìm thấy sản phẩm</h1>
        <p className="text-body-md text-on-surface-variant">Sản phẩm không tồn tại hoặc đã ngừng kinh doanh.</p>
        <button
          type="button"
          onClick={() => navigate("products", {})}
          className="px-6 py-2.5 rounded bg-primary text-on-primary text-label-md font-semibold"
        >
          Xem tất cả sản phẩm
        </button>
      </section>
    );
  }

  const images = product.gallery?.length ? product.gallery : [product.image];
  const isFav = wishlist.includes(product.id);
  const related = products
    .filter((p) => p.active && p.id !== product.id && p.filterGroup === product.filterGroup)
    .slice(0, 4);

  return (
    <div className="max-w-[1440px] mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop py-space-lg space-y-space-xl">
      <nav className="flex flex-wrap items-center gap-space-xs text-body-sm text-on-surface-variant">
        <button type="button" onClick={() => navigate("home")} className="hover:text-primary">
          Trang chủ
        </button>
        <span>/</span>
        <button type="button" onClick={() => navigate("products", { category: product.category })} className="hover:text-primary">
          {product.categoryLabel}
        </button>
        <span>/</span>
        <span className="text-primary font-medium">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-space-xl items-start">
        <div className="space-y-3">
          <div className="aspect-[3/4] max-h-[720px] w-full rounded-xl overflow-hidden bg-surface-container-low">
            <SafeImage src={images[imageIndex] || images[0]} alt={product.name} className="w-full h-full object-cover" />
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto p-1">
              {images.map((src, i) => (
                <button
                  key={`${src}-${i}`}
                  type="button"
                  aria-label={`Ảnh ${i + 1}`}
                  onClick={() => setImageIndex(i)}
                  className={`w-16 h-20 shrink-0 rounded overflow-hidden ${i === imageIndex ? "ring-2 ring-primary" : "opacity-70 hover:opacity-100"}`}
                >
                  <SafeImage src={src} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-space-md">
          <div className="space-y-2">
            <p className="text-caption uppercase tracking-wider text-secondary font-semibold">
              {product.brand} • SKU: {product.sku}
            </p>
            <h1 className="font-headline-lg text-headline-lg text-on-surface">{product.name}</h1>
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-[28px] font-bold text-primary tabular-nums">{formatVND(product.price)}</span>
              {product.originalPrice && (
                <>
                  <span className="text-body-md text-outline line-through tabular-nums">{formatVND(product.originalPrice)}</span>
                  <span className="px-2 py-0.5 rounded bg-error-container text-error text-caption font-semibold">
                    {product.discountBadge}
                  </span>
                </>
              )}
            </div>
            <p className="text-body-sm text-on-surface-variant">Đã bán {product.soldCount}</p>
          </div>

          <ProductPurchase product={product} />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              className="flex-1 py-2.5 px-4 rounded border border-outline-variant text-on-surface text-label-md font-semibold flex items-center justify-center gap-2 hover:bg-surface-container"
            >
              <span
                className={`material-symbols-outlined text-[18px] ${isFav ? "text-error" : ""}`}
                style={isFav ? { fontVariationSettings: '"FILL" 1' } : undefined}
              >
                favorite
              </span>
              {isFav ? "Bỏ yêu thích" : "Yêu thích"}
            </button>
          </div>

          <div className="space-y-1 text-body-md">
            <h2 className="font-title-md text-title-md font-semibold text-on-surface">Mô tả</h2>
            <p className="text-on-surface-variant whitespace-pre-line">{product.description}</p>
            <p className="text-on-surface-variant">
              <strong>Chất liệu:</strong> {product.material}
            </p>
          </div>

          <ProductReviews product={product} />
        </div>
      </div>

      {related.length > 0 && (
        <section className="space-y-space-md">
          <h2 className="font-headline-sm text-headline-sm text-primary">Có thể bạn cũng thích</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter">
            {related.map((p) => (
              <button key={p.id} type="button" onClick={() => openProductPage(p.id)} className="text-left space-y-2 group">
                <SafeImage src={p.image} alt={p.name} className="w-full aspect-[3/4] object-cover rounded-lg" />
                <span className="block text-body-md font-medium text-on-surface group-hover:text-primary line-clamp-1">{p.name}</span>
                <span className="block text-body-sm font-semibold text-primary tabular-nums">{formatVND(p.price)}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
