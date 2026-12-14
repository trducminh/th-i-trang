export function formatVND(amount: number): string {
  return `${Math.round(amount).toLocaleString("vi-VN")} đ`;
}

export function formatVNDShort(amount: number): string {
  if (amount >= 1_000_000_000) {
    return `${(amount / 1_000_000_000).toFixed(3).replace(/\.?0+$/, "")}B ₫`;
  }
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(1)}M ₫`;
  }
  return `${Math.round(amount).toLocaleString("vi-VN")} ₫`;
}
