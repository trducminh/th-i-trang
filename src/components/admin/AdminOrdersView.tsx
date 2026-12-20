import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useStore } from "../../context/StoreContext";
import { api } from "../../api";
import type { Order, OrderStatus, PaymentMethod } from "../../types";
import { formatVND } from "../../utils/format";
import { NEXT_STATUS, printInvoice } from "../../utils/orderFlow";
import { SafeImage } from "../common/SafeImage";

const STATUSES: OrderStatus[] = ["Chờ xác nhận", "Đang chuẩn bị", "Đang giao hàng", "Hoàn thành", "Đã hủy"];
const PAYMENTS: Array<{ key: PaymentMethod; label: string }> = [
  { key: "cod", label: "COD" },
  { key: "vietqr", label: "VietQR" },
  { key: "card", label: "Thẻ quốc tế" },
  { key: "ewallet", label: "Ví điện tử" },
];
const STATUS_CLASS: Record<string, string> = {
  "Chờ xác nhận": "bg-amber-100 text-amber-800",
  "Đang chuẩn bị": "bg-sky-100 text-sky-800",
  "Đang giao hàng": "bg-indigo-100 text-indigo-800",
  "Hoàn thành": "bg-emerald-100 text-emerald-800",
  "Đã hủy": "bg-rose-100 text-rose-800",
};

export const AdminOrdersView: React.FC = () => {
  const { updateOrderStatus, confirmOrderPayment, showToast, searchQuery, currentAdmin } = useStore();
  const readOnly = currentAdmin?.roleKey === "stylist";
  const [status, setStatus] = useState("");
  const [payment, setPayment] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [list, setList] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setList(await api.getOrders({ status, payment, from, to }));
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Không tải được đơn hàng.", "error");
    } finally {
      setLoading(false);
    }
  }, [status, payment, from, to, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const q = searchQuery.trim().toLowerCase();
  const visible = useMemo(
    () =>
      q
        ? list.filter((o) =>
            [o.id, o.customerName, o.customerPhone, o.customerEmail || ""].some((s) => s.toLowerCase().includes(q))
          )
        : list,
    [list, q]
  );

  const replace = (o: Order) => {
    setList((prev) => prev.map((x) => (x.id === o.id ? o : x)));
    setSelected(o);
  };

  const changeStatus = async (o: Order, next: OrderStatus) => {
    if (next === "Đã hủy" && !window.confirm(`Hủy đơn ${o.id}? Tồn kho sẽ được cộng lại.`)) return;
    setBusy(true);
    const updated = await updateOrderStatus(o.id, next);
    setBusy(false);
    if (updated) replace(updated);
  };

  const confirmPaid = async (o: Order) => {
    setBusy(true);
    const updated = await confirmOrderPayment(o.id);
    setBusy(false);
    if (updated) replace(updated);
  };

  const totalRevenue = visible.filter((o) => o.status !== "Đã hủy").reduce((s, o) => s + o.total, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-headline-md text-headline-md text-on-surface font-semibold">Quản lý đơn hàng</h1>
          <p className="text-body-sm text-on-surface-variant">
            {visible.length} đơn • Doanh thu (không tính đơn hủy): {formatVND(totalRevenue)}
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="px-4 py-2 rounded border border-outline-variant text-label-md hover:bg-surface-container"
        >
          Tải lại
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/20">
        <label className="text-caption text-on-surface-variant space-y-1">
          <span>Trạng thái</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full h-10 px-2 rounded border border-outline-variant bg-surface-container-low text-body-sm">
            <option value="">Tất cả</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="text-caption text-on-surface-variant space-y-1">
          <span>Thanh toán</span>
          <select value={payment} onChange={(e) => setPayment(e.target.value)} className="w-full h-10 px-2 rounded border border-outline-variant bg-surface-container-low text-body-sm">
            <option value="">Tất cả</option>
            {PAYMENTS.map((p) => (
              <option key={p.key} value={p.key}>{p.label}</option>
            ))}
          </select>
        </label>
        <label className="text-caption text-on-surface-variant space-y-1">
          <span>Từ ngày</span>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-full h-10 px-2 rounded border border-outline-variant bg-surface-container-low text-body-sm" />
        </label>
        <label className="text-caption text-on-surface-variant space-y-1">
          <span>Đến ngày</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-full h-10 px-2 rounded border border-outline-variant bg-surface-container-low text-body-sm" />
        </label>
        <div className="flex items-end">
          <button
            type="button"
            onClick={() => {
              setStatus("");
              setPayment("");
              setFrom("");
              setTo("");
            }}
            className="w-full h-10 rounded text-label-md text-primary hover:bg-primary-fixed/30"
          >
            Xóa bộ lọc
          </button>
        </div>
      </div>

      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/20 overflow-x-auto">
        <table className="w-full text-body-sm">
          <thead className="bg-surface-container-low text-on-surface-variant text-left">
            <tr>
              <th className="px-4 py-3">Mã đơn</th>
              <th className="px-4 py-3">Khách hàng</th>
              <th className="px-4 py-3">Ngày đặt</th>
              <th className="px-4 py-3">Thanh toán</th>
              <th className="px-4 py-3 text-right">Tổng tiền</th>
              <th className="px-4 py-3">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/15">
            {loading && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-outline">Đang tải…</td>
              </tr>
            )}
            {!loading && visible.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-outline">Không có đơn hàng phù hợp.</td>
              </tr>
            )}
            {!loading &&
              visible.map((o) => (
                <tr key={o.id} onClick={() => setSelected(o)} className="hover:bg-surface-container-low cursor-pointer">
                  <td className="px-4 py-3 font-mono font-bold text-primary">{o.id}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-on-surface">{o.customerName}</div>
                    <div className="text-caption text-outline">{o.customerPhone}</div>
                  </td>
                  <td className="px-4 py-3">{o.date}</td>
                  <td className="px-4 py-3">
                    {o.paymentLabel}
                    <div className="text-caption text-outline">{o.paymentStatus}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatVND(o.total)}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-caption font-semibold ${STATUS_CLASS[o.status] || ""}`}>{o.status}</span>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div onClick={() => setSelected(null)} className="fixed inset-0 z-[90] bg-on-background/50 flex items-center justify-center p-4">
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={`Chi tiết đơn ${selected.id}`}
            className="bg-surface-container-lowest rounded-xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-headline-sm text-headline-sm font-semibold font-mono text-primary">{selected.id}</h2>
                <span className={`inline-block mt-1 px-2 py-0.5 rounded text-caption font-semibold ${STATUS_CLASS[selected.status] || ""}`}>
                  {selected.status}
                </span>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="Đóng" className="w-8 h-8 rounded-full hover:bg-surface-container">
                ✕
              </button>
            </div>

            <div className="text-body-sm space-y-1 text-on-surface-variant">
              <p><strong className="text-on-surface">{selected.customerName}</strong> • {selected.customerPhone}{selected.customerEmail ? ` • ${selected.customerEmail}` : ""}</p>
              <p>{selected.shippingAddress}{selected.city ? `, ${selected.city}` : ""}</p>
              <p>{selected.date} • {selected.paymentLabel} ({selected.paymentStatus})</p>
              {selected.note && <p>Ghi chú: {selected.note}</p>}
            </div>

            <ul className="divide-y divide-outline-variant/15">
              {selected.items.map((it, i) => (
                <li key={i} className="py-2 flex items-center gap-3">
                  <SafeImage src={it.image} alt={it.name} className="w-10 h-12 rounded object-cover" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-on-surface truncate">{it.name}</p>
                    <p className="text-caption text-outline">{it.sku} • {it.size} / {it.colorName} • x{it.quantity}</p>
                  </div>
                  <span className="tabular-nums">{formatVND(it.price * it.quantity)}</span>
                </li>
              ))}
            </ul>

            <div className="text-body-sm space-y-1 border-t border-outline-variant/20 pt-3">
              <div className="flex justify-between"><span>Tạm tính</span><span className="tabular-nums">{formatVND(selected.subtotal)}</span></div>
              <div className="flex justify-between"><span>Giảm giá</span><span className="tabular-nums">-{formatVND(selected.discount)}</span></div>
              <div className="flex justify-between"><span>Phí ship</span><span className="tabular-nums">{formatVND(selected.shippingFee)}</span></div>
              <div className="flex justify-between font-bold text-on-surface"><span>Tổng</span><span className="tabular-nums">{formatVND(selected.total)}</span></div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              {!readOnly && NEXT_STATUS[selected.status].map((next) => (
                <button
                  key={next}
                  type="button"
                  disabled={busy}
                  onClick={() => changeStatus(selected, next)}
                  className={`px-3 py-2 rounded text-label-md font-semibold disabled:opacity-50 ${
                    next === "Đã hủy" ? "border border-error text-error" : "bg-primary text-on-primary"
                  }`}
                >
                  {next === "Đã hủy" ? "Hủy đơn" : `Chuyển: ${next}`}
                </button>
              ))}
              {!readOnly && selected.paymentStatus === "Chờ thanh toán" && selected.paymentMethod !== "cod" && selected.status !== "Đã hủy" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => confirmPaid(selected)}
                  className="px-3 py-2 rounded bg-secondary text-on-secondary text-label-md font-semibold disabled:opacity-50"
                >
                  Xác nhận đã nhận tiền
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (!printInvoice(selected)) showToast("Trình duyệt đã chặn cửa sổ in hóa đơn.", "warning");
                }}
                className="px-3 py-2 rounded border border-outline-variant text-label-md ml-auto"
              >
                In hóa đơn
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
