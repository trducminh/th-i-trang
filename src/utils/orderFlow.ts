import type { Order, OrderStatus } from "../types";
import { formatVND } from "./format";

/** Trạng thái kế tiếp hợp lệ (khớp ORDER_FLOW ở server). */
export const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  "Chờ xác nhận": ["Đang chuẩn bị", "Đang giao hàng", "Đã hủy"],
  "Đang chuẩn bị": ["Đang giao hàng", "Đã hủy"],
  "Đang giao hàng": ["Hoàn thành", "Đã hủy"],
  "Hoàn thành": [],
  "Đã hủy": [],
};

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Mở cửa sổ hóa đơn và gọi lệnh in của trình duyệt. */
export function printInvoice(order: Order) {
  const w = window.open("", "_blank", "width=800,height=900");
  if (!w) return false;
  const rows = order.items
    .map(
      (it, i) => `<tr><td>${i + 1}</td><td>${esc(it.name)}<br><small>${esc(it.sku)} • ${esc(it.size)} / ${esc(it.colorName)}</small></td>
        <td class="r">${it.quantity}</td><td class="r">${formatVND(it.price)}</td><td class="r">${formatVND(it.price * it.quantity)}</td></tr>`
    )
    .join("");
  w.document.write(`<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>Hóa đơn ${esc(order.id)}</title>
<style>body{font-family:Arial,sans-serif;color:#1a1a1a;margin:32px}h1{margin:0;font-size:22px}table{width:100%;border-collapse:collapse;margin-top:16px}
th,td{border-bottom:1px solid #ddd;padding:8px;text-align:left;font-size:13px}.r{text-align:right}.muted{color:#666;font-size:13px}
.sum td{border:none;padding:4px 8px}.total td{font-weight:bold;font-size:15px}</style></head><body>
<h1>K&amp;M Fashion Atelier</h1><p class="muted">HÓA ĐƠN BÁN HÀNG • ${esc(order.id)} • ${esc(order.date)}</p>
<p><strong>Khách hàng:</strong> ${esc(order.customerName)} • ${esc(order.customerPhone)}${order.customerEmail ? ` • ${esc(order.customerEmail)}` : ""}<br>
<strong>Địa chỉ:</strong> ${esc(order.shippingAddress)}${order.city ? `, ${esc(order.city)}` : ""}<br>
<strong>Thanh toán:</strong> ${esc(order.paymentLabel)}${order.paymentStatus ? ` (${esc(order.paymentStatus)})` : ""} • <strong>Trạng thái:</strong> ${esc(order.status)}</p>
${order.note ? `<p><strong>Ghi chú:</strong> ${esc(order.note)}</p>` : ""}
<table><thead><tr><th>#</th><th>Sản phẩm</th><th class="r">SL</th><th class="r">Đơn giá</th><th class="r">Thành tiền</th></tr></thead><tbody>${rows}</tbody></table>
<table class="sum"><tr><td class="r">Tạm tính</td><td class="r" style="width:140px">${formatVND(order.subtotal)}</td></tr>
<tr><td class="r">Giảm giá</td><td class="r">-${formatVND(order.discount)}</td></tr>
<tr><td class="r">Phí vận chuyển</td><td class="r">${formatVND(order.shippingFee)}</td></tr>
<tr class="total"><td class="r">Tổng cộng</td><td class="r">${formatVND(order.total)}</td></tr></table>
<p class="muted" style="margin-top:32px">Cảm ơn quý khách đã mua sắm tại K&amp;M Fashion.</p>
<script>window.onload=function(){window.print()}</script></body></html>`);
  w.document.close();
  return true;
}
