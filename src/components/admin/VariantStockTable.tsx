import React from "react";

export const variantKey = (size: string, color: string) => `${size}|${color}`;

/** Bảng nhập tồn kho riêng cho từng size x màu. */
export const VariantStockTable: React.FC<{
  sizes: string[];
  colors: string[];
  stocks: Record<string, number>;
  onChange: (key: string, stock: number) => void;
}> = ({ sizes, colors, stocks, onChange }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-body-sm">
      <thead>
        <tr className="text-left text-on-surface-variant">
          <th className="p-1.5 font-medium">Size \ Màu</th>
          {colors.map((c) => (
            <th key={c} className="p-1.5 font-medium">{c}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {sizes.map((s) => (
          <tr key={s}>
            <th className="p-1.5 text-left font-semibold text-on-surface">{s}</th>
            {colors.map((c) => (
              <td key={c} className="p-1">
                <input
                  type="number"
                  min={0}
                  aria-label={`Tồn kho ${s} / ${c}`}
                  value={stocks[variantKey(s, c)] ?? 0}
                  onChange={(e) => onChange(variantKey(s, c), Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                  className="w-20 h-9 px-2 rounded bg-surface-container-low text-on-surface tabular-nums focus:ring-1 focus:ring-primary outline-none"
                />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
