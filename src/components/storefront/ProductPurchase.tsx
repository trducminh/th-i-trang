import React, { useEffect, useState } from "react";
import { useStore } from "../../context/StoreContext";
import type { Product } from "../../types";

/** Chọn size, màu, số lượng rồi thêm vào giỏ. Biến thể hết hàng không chọn được. */
export const ProductPurchase: React.FC<{ product: Product; onAdded?: () => void }> = ({ product, onAdded }) => {
  const { addToCart } = useStore();
  const [size, setSize] = useState("");
  const [colorIndex, setColorIndex] = useState(0);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    const first = product.variants.find((v) => v.stock > 0);
    setSize(first?.size || product.sizes[0] || "M");
    setColorIndex(Math.max(0, product.colors.findIndex((c) => c.name === first?.color)));
    setQty(1);
    // Chỉ chọn lại từ đầu khi đổi sản phẩm, không phải khi tồn kho được tải lại
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  const stockOf = (s: string, colorName?: string) =>
    product.variants
      .filter((v) => v.size === s && (colorName === undefined || v.color === colorName))
      .reduce((sum, v) => sum + v.stock, 0);

  const color = product.colors[colorIndex];
  const available = stockOf(size, color?.name);

  const selectSize = (s: string) => {
    setSize(s);
    setQty(1);
    if (color && stockOf(s, color.name) === 0) {
      const idx = product.colors.findIndex((c) => stockOf(s, c.name) > 0);
      if (idx >= 0) setColorIndex(idx);
    }
  };

  return (
    <div className="space-y-space-sm">
      <div>
        <span className="block font-label-md text-label-md font-semibold text-on-surface mb-1.5">Chọn kích thước:</span>
        <div className="flex flex-wrap gap-2">
          {product.sizes.map((sz) => (
            <button
              key={sz}
              type="button"
              aria-pressed={size === sz}
              disabled={stockOf(sz) === 0}
              title={stockOf(sz) === 0 ? "Hết hàng" : undefined}
              onClick={() => selectSize(sz)}
              className={`px-3 py-1.5 rounded text-body-sm font-medium border transition-colors disabled:opacity-40 disabled:line-through disabled:cursor-not-allowed ${
                size === sz
                  ? "border-primary bg-primary text-on-primary"
                  : "border-outline-variant hover:border-primary text-on-surface"
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      {product.colors.length > 0 && (
        <div>
          <span className="block font-label-md text-label-md font-semibold text-on-surface mb-1.5">
            Màu sắc: <span className="text-primary font-normal">{color?.name}</span>
          </span>
          <div className="flex items-center gap-2">
            {product.colors.map((c, idx) => {
              const out = stockOf(size, c.name) === 0;
              return (
                <button
                  key={c.name}
                  type="button"
                  aria-label={c.name}
                  aria-pressed={colorIndex === idx}
                  disabled={out}
                  onClick={() => {
                    setColorIndex(idx);
                    setQty(1);
                  }}
                  title={out ? `${c.name} (hết hàng)` : c.name}
                  style={{ backgroundColor: c.hex }}
                  className={`w-6 h-6 rounded-full border border-outline-variant/50 transition-transform disabled:opacity-25 disabled:cursor-not-allowed ${
                    colorIndex === idx ? "ring-2 ring-primary ring-offset-2 scale-110" : ""
                  }`}
                />
              );
            })}
          </div>
        </div>
      )}

      <div>
        <span className="block font-label-md text-label-md font-semibold text-on-surface mb-1.5">Số lượng:</span>
        <div className="inline-flex items-center border border-outline-variant rounded">
          <button
            type="button"
            aria-label="Giảm số lượng"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="px-3 py-1 hover:bg-surface-container text-on-surface-variant font-bold"
          >
            -
          </button>
          <span className="px-3 py-1 font-semibold text-on-surface tabular-nums">{qty}</span>
          <button
            type="button"
            aria-label="Tăng số lượng"
            onClick={() => setQty((q) => Math.min(Math.max(1, available), q + 1))}
            className="px-3 py-1 hover:bg-surface-container text-on-surface-variant font-bold"
          >
            +
          </button>
        </div>
        <span className="ml-3 text-caption text-on-surface-variant">
          {available > 0 ? `Còn ${available} sản phẩm` : "Hết hàng"}
        </span>
      </div>

      <button
        type="button"
        disabled={available === 0 || !product.active}
        onClick={() => {
          addToCart(product, { size, colorName: color?.name, colorHex: color?.hex, quantity: qty });
          onAdded?.();
        }}
        className="w-full py-3 bg-primary hover:bg-primary-container text-on-primary rounded font-label-md text-label-md font-semibold flex items-center justify-center gap-2 transition-colors shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <span className="material-symbols-outlined text-[20px]">shopping_bag</span>
        <span>Thêm vào giỏ hàng ngay</span>
      </button>
    </div>
  );
};
