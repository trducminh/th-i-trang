import React, { useCallback, useEffect, useMemo, useState } from "react";
import { canAccess } from "../../utils/adminAccess";
import { useStore } from "../../context/StoreContext";
import { formatVND, formatVNDShort } from "../../utils/format";
import { AdminStats, Order, OrderStatus } from "../../types";
import { api } from "../../api";
import { NEXT_STATUS } from "../../utils/orderFlow";
import { SafeImage } from "../common/SafeImage";

type PeriodFilter = "day" | "week" | "month";

export const AdminDashboardView: React.FC = () => {
  const { orders, updateOrderStatus, navigate, showToast, searchQuery, currentAdmin } = useStore();
  const canSeeOrders = canAccess(currentAdmin, "admin-orders");
  const canManageProducts = canAccess(currentAdmin, "admin-products");

  const [period, setPeriod] = useState<PeriodFilter>("month");
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showAllOrders, setShowAllOrders] = useState(false);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const loadStats = useCallback(() => {
    api.stats(period).then(setStats).catch((err) => showToast(err instanceof Error ? err.message : "Không tải được số liệu.", "error"));
  }, [period, showToast]);
  useEffect(() => {
    loadStats();
  }, [loadStats]);
  const REVENUE_MONTHS = stats?.revenueMonths || [];

  const pct = (cur: number, prev: number) =>
    prev === 0 ? (cur > 0 ? "+100%" : "0%") : `${cur >= prev ? "+" : ""}${(((cur - prev) / prev) * 100).toFixed(1)}%`;
  const sc = stats?.statusCounts;
  const allOrders = sc ? Object.values(sc).reduce((a, b) => a + b, 0) : 0;
  const share = (n: number) => (allOrders ? (n / allOrders) * 100 : 0);
  const kpiStats = {
    revenue: stats?.revenue || 0,
    total: stats?.orders || 0,
    avg: stats?.avgOrderValue || 0,
    pending: sc?.["Chờ xác nhận"] || 0,
    preparing: sc?.["Đang chuẩn bị"] || 0,
    shipping: sc?.["Đang giao hàng"] || 0,
    completed: sc?.["Hoàn thành"] || 0,
    cancelled: sc?.["Đã hủy"] || 0,
    delta: pct(stats?.revenue || 0, stats?.prevRevenue || 0),
    orderDelta: pct(stats?.orders || 0, stats?.prevOrders || 0),
  };
  const CIRC = 2 * Math.PI * 65;
  const donut = (() => {
    let offset = 0;
    return ([
      [kpiStats.completed, "#2F5D50"],
      [kpiStats.shipping + kpiStats.preparing, "#755940"],
      [kpiStats.pending, "#D49B42"],
      [kpiStats.cancelled, "#BA1A1A"],
    ] as Array<[number, string]>).map(([n, color]) => {
      const len = (share(n) / 100) * CIRC;
      const seg = { color, dash: `${len} ${CIRC - len}`, offset: -offset };
      offset += len;
      return seg;
    });
  })();

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? orders.filter(
          (o) =>
            o.id.toLowerCase().includes(q) ||
            o.customerName.toLowerCase().includes(q) ||
            o.status.toLowerCase().includes(q)
        )
      : orders;
    return showAllOrders ? list : list.slice(0, 5);
  }, [orders, searchQuery, showAllOrders]);

  const topProducts = stats?.topProducts || [];

  const statusBadge = (status: OrderStatus) => {
    switch (status) {
      case "Hoàn thành":
        return "bg-primary-fixed text-primary font-semibold";
      case "Đang chuẩn bị":
        return "bg-tertiary-fixed text-on-tertiary-fixed font-semibold";
      case "Đang giao hàng":
        return "bg-secondary-container text-on-secondary-container font-semibold";
      case "Chờ xác nhận":
        return "bg-secondary-fixed text-tertiary-container font-semibold";
      case "Đã hủy":
        return "bg-error-container text-error font-semibold";
    }
  };

  const activeMonth =
    (hoveredMonthIdx !== null ? REVENUE_MONTHS[hoveredMonthIdx] : undefined) ||
    REVENUE_MONTHS.find((m) => m.isPeak) ||
    REVENUE_MONTHS[REVENUE_MONTHS.length - 1] || { label: "-", revenue: 0, orders: 0 };

  const niceMax = (v: number) => {
    if (v <= 0) return 4;
    const step = Math.pow(10, Math.floor(Math.log10(v)));
    return Math.ceil(v / step) * step;
  };
  const maxRevenue = niceMax(Math.max(0, ...REVENUE_MONTHS.map((m) => m.revenue)));
  const maxOrders = niceMax(Math.max(0, ...REVENUE_MONTHS.map((m) => m.orders)));
  const fmtAxis = (v: number) => `${Number.isInteger(v) ? v : v.toFixed(1)}M`;
  const trendIcon = (d: string) => (d.startsWith("-") ? "trending_down" : "trending_up");

  // SVG chart polyline coords
  const polyPoints = REVENUE_MONTHS.map((m, idx) => {
    const x = 73 + idx * 57;
    const y = Math.round(220 - (m.orders / maxOrders) * 185);
    return `${x},${y}`;
  }).join(" ");

  return (
    <div className="flex flex-col w-full pb-space-xl">
      {/* Header & Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-space-lg mb-space-lg">
        <div className="flex flex-col gap-space-xs">
          <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight font-light">
            Tổng Quan Hoạt Động &amp; Doanh Thu
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-space-sm bg-surface-container-lowest p-space-xs rounded-lg shadow-sm border border-outline-variant/20">
          <div className="flex items-center p-0.5 bg-surface-container-high rounded-lg text-on-surface">
            {(
              [
                ["day", "Theo ngày"],
                ["week", "Theo tuần"],
                ["month", "Theo tháng"],
              ] as Array<[PeriodFilter, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPeriod(key)}
                className={`px-space-md py-1.5 rounded font-label-md text-label-md transition-all ${
                  period === key
                    ? "bg-surface-container-lowest text-primary font-semibold shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-space-xs px-space-md py-1.5 bg-surface-container-lowest rounded-lg border border-outline-variant/20">
            <span className="material-symbols-outlined text-[18px] text-surface-tint">
              calendar_today
            </span>
            <span className="font-body-sm text-body-sm text-on-surface">
              {period === "day" ? "1 ngày" : period === "week" ? "7 ngày" : "30 ngày"}:
            </span>
            {period !== "day" && (
              <>
                <span className="font-body-sm text-body-sm text-on-surface font-medium">
                  {stats ? stats.from.split("-").reverse().join("/") : "…"}
                </span>
                <span className="material-symbols-outlined text-[14px] text-outline">arrow_forward</span>
              </>
            )}
            <span className="font-body-sm text-body-sm text-on-surface font-medium">
              {stats ? stats.to.split("-").reverse().join("/") : "…"}
            </span>
          </div>

        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-space-md mb-space-lg">
        <div className="bg-surface-container-lowest p-space-md rounded-lg shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow border border-outline-variant/15">
          <div className="flex items-center justify-between mb-space-xs">
            <span className="font-label-md text-label-md text-on-surface-variant">
              Doanh thu trong kỳ
            </span>
            <span className="w-7 h-7 rounded-full bg-surface-container-low flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[16px]">payments</span>
            </span>
          </div>
          <div>
            <div className="font-headline-sm text-headline-sm text-primary font-medium tracking-tight tabular-nums">
              {Math.round(kpiStats.revenue).toLocaleString("vi-VN")}{" "}
              <span className="font-body-sm text-body-sm">₫</span>
            </div>
            <div className="flex items-center gap-1 mt-space-xs">
              <span className="material-symbols-outlined text-[16px] text-surface-tint">
                {trendIcon(kpiStats.delta)}
              </span>
              <span className="font-label-sm text-label-sm font-semibold text-surface-tint">
                {kpiStats.delta}
              </span>
              <span className="font-caption text-caption text-outline">so với kỳ trước</span>
            </div>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-space-md rounded-lg shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow border border-outline-variant/15">
          <div className="flex items-center justify-between mb-space-xs">
            <span className="font-label-md text-label-md text-on-surface-variant">
              Tổng số đơn hàng
            </span>
            <span className="w-7 h-7 rounded-full bg-surface-container-low flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[16px]">receipt_long</span>
            </span>
          </div>
          <div>
            <div className="font-headline-sm text-headline-sm text-on-surface font-medium tracking-tight tabular-nums">
              {kpiStats.total}{" "}
              <span className="font-body-sm text-body-sm text-on-surface-variant">đơn</span>
            </div>
            <div className="flex items-center gap-1 mt-space-xs">
              <span className="material-symbols-outlined text-[16px] text-surface-tint">
                {trendIcon(kpiStats.orderDelta)}
              </span>
              <span className="font-label-sm text-label-sm font-semibold text-surface-tint">
                {kpiStats.orderDelta}
              </span>
              <span className="font-caption text-caption text-outline">
                TB {formatVNDShort(kpiStats.avg)}/đơn
              </span>
            </div>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-space-md rounded-lg shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow border border-outline-variant/15">
          <div className="flex items-center justify-between mb-space-xs">
            <span className="font-label-md text-label-md text-on-surface-variant">
              Đơn chờ xử lý
            </span>
            <span className="w-7 h-7 rounded-full bg-secondary-container flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined text-[16px]">pending_actions</span>
            </span>
          </div>
          <div>
            <div className="font-headline-sm text-headline-sm text-tertiary-container font-medium tracking-tight tabular-nums">
              {kpiStats.pending}{" "}
              <span className="font-body-sm text-body-sm text-on-surface-variant">đơn</span>
            </div>
            <div className="flex items-center gap-1 mt-space-xs">
              <span className="font-caption text-caption text-outline">cần duyệt (toàn thời gian)</span>
            </div>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-space-md rounded-lg shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow border border-outline-variant/15">
          <div className="flex items-center justify-between mb-space-xs">
            <span className="font-label-md text-label-md text-on-surface-variant">
              Đơn hoàn thành
            </span>
            <span className="w-7 h-7 rounded-full bg-primary-fixed flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[16px]">check_circle</span>
            </span>
          </div>
          <div>
            <div className="font-headline-sm text-headline-sm text-primary font-medium tracking-tight tabular-nums">
              {kpiStats.completed}{" "}
              <span className="font-body-sm text-body-sm text-on-surface-variant">đơn</span>
            </div>
            <div className="flex items-center gap-1 mt-space-xs">
              <span className="font-caption text-caption text-outline">
                tỷ lệ {share(kpiStats.completed).toFixed(1)}%
              </span>
            </div>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-space-md rounded-lg shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow border border-outline-variant/15">
          <div className="flex items-center justify-between mb-space-xs">
            <span className="font-label-md text-label-md text-on-surface-variant">
              Đơn đã hủy
            </span>
            <span className="w-7 h-7 rounded-full bg-error-container flex items-center justify-center text-error">
              <span className="material-symbols-outlined text-[16px]">cancel</span>
            </span>
          </div>
          <div>
            <div className="font-headline-sm text-headline-sm text-error font-medium tracking-tight tabular-nums">
              {kpiStats.cancelled}{" "}
              <span className="font-body-sm text-body-sm text-on-surface-variant">đơn</span>
            </div>
            <div className="flex items-center gap-1 mt-space-xs">
              <span className="font-caption text-caption text-outline">
                tỷ lệ {share(kpiStats.cancelled).toFixed(1)}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {stats && stats.lowStock.length > 0 && (
        <div role="alert" className="mb-space-lg p-space-md rounded-lg border border-error/30 bg-error-container/40">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2 className="font-title-md text-title-md text-error font-semibold">
              Cảnh báo sắp hết hàng ({stats.lowStock.length} sản phẩm dưới 20% tồn kho tối đa)
            </h2>
            {canManageProducts && (
              <button type="button" onClick={() => navigate("admin-products")} className="text-label-md text-primary hover:underline">
                Quản lý kho
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {stats.lowStock.slice(0, 12).map((p) => (
              <span key={p.id} className="px-2 py-1 rounded bg-surface-container-lowest text-caption border border-outline-variant/30">
                {p.name} • <span className="font-mono">{p.sku}</span> •{" "}
                <strong className={p.stock === 0 ? "text-error" : "text-on-surface"}>
                  {p.stock === 0 ? "hết hàng" : `còn ${p.stock}`}
                </strong>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg mb-space-lg">
        {/* Combined Column & Line Chart (8 Cols) */}
        <div className="lg:col-span-8 bg-surface-container-lowest p-space-lg rounded-lg shadow-sm flex flex-col justify-between border border-outline-variant/15">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-space-md gap-space-sm">
            <div>
              <h2 className="font-title-md text-title-md text-on-surface font-semibold">
                Tăng Trưởng Doanh Thu &amp; Khối Lượng Đơn Hàng
              </h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Doanh thu và số đơn theo tháng (Đơn vị: Triệu VNĐ &amp; Số đơn)
              </p>
            </div>
            <div className="flex items-center gap-space-md">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-primary-container" />
                <span className="font-caption text-caption text-on-surface-variant">
                  Doanh thu (triệu ₫)
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-secondary" />
                <span className="w-2 h-2 rounded-full bg-secondary" />
                <span className="font-caption text-caption text-on-surface-variant">
                  Số lượng đơn hàng
                </span>
              </div>
            </div>
          </div>

          <div className="w-full h-72 relative mt-space-sm">
            <svg className="w-full h-full overflow-visible" viewBox="0 0 760 260">
              <defs>
                <linearGradient id="barGradient" x1="0%" x2="0%" y1="0%" y2="100%">
                  <stop offset="0%" stopColor="#2F5D50" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#154539" stopOpacity="0.75" />
                </linearGradient>
                <linearGradient id="lineGlow" x1="0%" x2="100%" y1="0%" y2="0%">
                  <stop offset="0%" stopColor="#755940" />
                  <stop offset="100%" stopColor="#C4A675" />
                </linearGradient>
              </defs>

              {[20, 70, 120, 170, 220].map((yPos) => (
                <line key={yPos} stroke="#ECEFEC" strokeWidth="1" x1="40" x2="740" y1={yPos} y2={yPos} />
              ))}

              <text fill="#717975" fontSize="10" textAnchor="end" x="32" y="24">{fmtAxis(maxRevenue * 1)}</text>
              <text fill="#717975" fontSize="10" textAnchor="end" x="32" y="74">{fmtAxis(maxRevenue * 0.75)}</text>
              <text fill="#717975" fontSize="10" textAnchor="end" x="32" y="124">{fmtAxis(maxRevenue * 0.5)}</text>
              <text fill="#717975" fontSize="10" textAnchor="end" x="32" y="174">{fmtAxis(maxRevenue * 0.25)}</text>
              <text fill="#717975" fontSize="10" textAnchor="end" x="32" y="224">0</text>

              {REVENUE_MONTHS.map((m, idx) => {
                const x = 62 + idx * 57;
                const height = Math.round((m.revenue / maxRevenue) * 200);
                const y = 220 - height;
                const isSelected = hoveredMonthIdx === idx;
                return (
                  <g
                    key={m.label}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredMonthIdx(idx)}
                  >
                    <rect
                      x={x}
                      y={y}
                      width="22"
                      height={height}
                      rx="2"
                      fill={isSelected ? "#154539" : "url(#barGradient)"}
                      opacity={1}
                    />
                    <text
                      x={x + 11}
                      y="242"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={isSelected ? "700" : "400"}
                      fill={isSelected ? "#154539" : "#717975"}
                    >
                      {m.label}
                    </text>
                  </g>
                );
              })}

              <polyline
                fill="none"
                points={polyPoints}
                stroke="url(#lineGlow)"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.5"
              />

              {REVENUE_MONTHS.map((m, idx) => {
                const cx = 73 + idx * 57;
                const cy = Math.round(220 - (m.orders / maxOrders) * 185);
                const isSelected = hoveredMonthIdx === idx;
                return (
                  <circle
                    key={m.label}
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 5.5 : 4}
                    fill={isSelected ? "#154539" : "#FAFAF8"}
                    stroke={isSelected ? "#FAFAF8" : "#755940"}
                    strokeWidth="2"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredMonthIdx(idx)}
                  />
                );
              })}
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-space-sm mt-space-sm bg-surface-container-low px-space-md py-space-xs rounded text-on-surface-variant font-caption text-caption">
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px] text-surface-tint">
                insights
              </span>
              Cao nhất: {fmtAxis(Math.max(0, ...REVENUE_MONTHS.map((m) => m.revenue)))} / tháng
            </span>
            <span className="text-on-surface font-medium">
              Đang chọn {activeMonth.label}:{" "}
              <strong className="text-primary">
                {Math.round(activeMonth.revenue * 1_000_000).toLocaleString("vi-VN")} ₫
              </strong>{" "}
              ({activeMonth.orders} đơn)
            </span>
          </div>
        </div>

        {/* Donut Chart (4 Cols) */}
        <div className="lg:col-span-4 bg-surface-container-lowest p-space-lg rounded-lg shadow-sm flex flex-col justify-between border border-outline-variant/15">
          <div>
            <h2 className="font-title-md text-title-md text-on-surface font-semibold">
              Tỷ Lệ Đơn Hàng Theo Trạng Thái
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Phân bố {allOrders} đơn hàng (toàn thời gian)
            </p>
          </div>

          <div className="flex items-center justify-center my-space-md relative">
            <svg className="transform -rotate-90" height="190" viewBox="0 0 190 190" width="190">
              <circle cx="95" cy="95" fill="none" r="65" stroke="#E8E2D5" strokeWidth="22" />
              {donut.map((seg) => (
                <circle
                  key={seg.color}
                  cx="95"
                  cy="95"
                  fill="none"
                  r="65"
                  stroke={seg.color}
                  strokeDasharray={seg.dash}
                  strokeDashoffset={seg.offset}
                  strokeWidth="22"
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="font-caption text-caption uppercase tracking-widest text-outline">
                Tỉ lệ hoàn tất
              </span>
              <span className="font-headline-md text-headline-md text-primary font-bold">{share(kpiStats.completed).toFixed(0)}%</span>
              <span className="font-caption text-caption text-surface-tint">
                {kpiStats.completed} đơn thành công
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-space-sm pt-space-xs">
            <div className="flex items-center gap-space-xs p-space-xs rounded hover:bg-surface-container-low">
              <span className="w-2.5 h-2.5 rounded-full bg-primary-container" />
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface">Hoàn thành</span>
                <span className="font-caption text-caption text-outline">
                  {share(kpiStats.completed).toFixed(1)}% ({kpiStats.completed})
                </span>
              </div>
            </div>
            <div className="flex items-center gap-space-xs p-space-xs rounded hover:bg-surface-container-low">
              <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface">Đang giao</span>
                <span className="font-caption text-caption text-outline">
                  {share(kpiStats.shipping + kpiStats.preparing).toFixed(1)}% ({kpiStats.shipping + kpiStats.preparing})
                </span>
              </div>
            </div>
            <div className="flex items-center gap-space-xs p-space-xs rounded hover:bg-surface-container-low">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D49B42]" />
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface">Chờ xử lý</span>
                <span className="font-caption text-caption text-outline">
                  {share(kpiStats.pending).toFixed(1)}% ({kpiStats.pending})
                </span>
              </div>
            </div>
            <div className="flex items-center gap-space-xs p-space-xs rounded hover:bg-surface-container-low">
              <span className="w-2.5 h-2.5 rounded-full bg-error" />
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface">Đã hủy</span>
                <span className="font-caption text-caption text-outline">
                  {share(kpiStats.cancelled).toFixed(1)}% ({kpiStats.cancelled})
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Lower Section: Recent Orders + Top 5 Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
        {/* Recent Orders Table */}
        {canSeeOrders && (
        <div className="lg:col-span-8 bg-surface-container-lowest rounded-lg shadow-sm flex flex-col justify-between overflow-hidden border border-outline-variant/15">
          <div className="p-space-lg flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm">
            <div>
              <h2 className="font-title-md text-title-md text-on-surface font-semibold flex items-center gap-space-xs">
                <span>Đơn Hàng Gần Đây</span>
                <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-surface-container-high text-on-surface-variant">
                  {orders.length} đơn đồng bộ
                </span>
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowAllOrders((p) => !p)}
              className="px-space-md py-1.5 rounded text-primary hover:bg-surface-container-low font-label-md text-label-md transition-colors self-start sm:self-auto"
            >
              {showAllOrders ? "Thu gọn" : "Tất cả đơn hàng"}
            </button>
          </div>

          <div className="w-full overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm tracking-wider uppercase">
                  <th className="py-space-sm px-space-md font-semibold">Mã đơn</th>
                  <th className="py-space-sm px-space-md font-semibold">Khách hàng</th>
                  <th className="py-space-sm px-space-md font-semibold">Ngày đặt</th>
                  <th className="py-space-sm px-space-md font-semibold">Phương thức</th>
                  <th className="py-space-sm px-space-md font-semibold text-right">Tổng tiền</th>
                  <th className="py-space-sm px-space-md font-semibold text-center">Trạng thái</th>
                  <th className="py-space-sm px-space-md font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container font-body-sm text-body-sm text-on-surface">
                {filteredOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-surface-container-low/60 transition-colors">
                    <td className="py-space-md px-space-md font-medium text-primary font-mono text-[13px]">
                      {ord.id}
                    </td>
                    <td className="py-space-md px-space-md">
                      <div className="flex items-center gap-space-xs">
                        <div className="w-7 h-7 rounded-full bg-primary-fixed flex items-center justify-center font-label-sm text-primary font-semibold shrink-0">
                          {ord.customerInitials}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-medium text-on-surface">{ord.customerName}</span>
                          <span className="text-[11px] text-outline">{ord.customerPhone}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-space-md px-space-md text-on-surface-variant">{ord.date}</td>
                    <td className="py-space-md px-space-md">
                      <span className="inline-flex items-center gap-1 font-label-sm text-[11px] text-on-surface-variant bg-surface-container px-2 py-0.5 rounded">
                        <span className="material-symbols-outlined text-[13px] text-primary">
                          {ord.paymentMethod === "vietqr"
                            ? "qr_code_2"
                            : ord.paymentMethod === "card"
                            ? "credit_card"
                            : "local_shipping"}
                        </span>
                        {ord.paymentLabel}
                      </span>
                    </td>
                    <td className="py-space-md px-space-md text-right font-medium text-on-surface font-mono tabular-nums">
                      {ord.total.toLocaleString("vi-VN")} ₫
                    </td>
                    <td className="py-space-md px-space-md text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] ${statusBadge(
                          ord.status
                        )}`}
                      >
                        {ord.status}
                      </span>
                    </td>
                    <td className="py-space-md px-space-md text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(ord)}
                        className="font-label-sm text-label-sm text-primary hover:underline hover:text-surface-tint"
                      >
                        Xem chi tiết
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-space-md flex flex-col sm:flex-row items-center justify-between gap-space-sm border-t border-surface-container">
            <span className="font-body-sm text-body-sm text-on-surface-variant">
              Hiển thị {filteredOrders.length} trong tổng số {orders.length} đơn hàng
            </span>
          </div>
        </div>
        )}

        {/* Top 5 Best Selling Products */}
        <div className={`${canSeeOrders ? "lg:col-span-4" : "lg:col-span-12"} bg-surface-container-lowest p-space-lg rounded-lg shadow-sm flex flex-col justify-between border border-outline-variant/15`}>
          <div>
            <div className="flex items-center justify-between pb-space-sm">
              <div>
                <h2 className="font-title-md text-title-md text-on-surface font-semibold">
                  Top Sản Phẩm Bán Chạy
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Xếp hạng theo sản lượng bán ra
                </p>
              </div>
              <span className="material-symbols-outlined text-[20px] text-surface-tint">star</span>
            </div>

            <div className="flex flex-col divide-y divide-surface-container mt-space-sm">
              {topProducts.map((prod, idx) => (
                <div
                  key={prod.id}
                  onClick={canManageProducts ? () => navigate("admin-products") : undefined}
                  className={`py-space-sm flex items-center gap-space-sm group ${canManageProducts ? "cursor-pointer" : ""}`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center font-label-sm text-label-sm font-bold flex-shrink-0 ${
                      idx === 0
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container-high text-on-surface"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="w-12 h-14 rounded overflow-hidden bg-surface-container-high flex-shrink-0">
                    <SafeImage
                      src={prod.image}
                      alt={prod.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex flex-col flex-1 min-w-0">
                    <span className="font-title-md text-body-md font-medium text-on-surface truncate group-hover:text-primary transition-colors">
                      {prod.name}
                    </span>
                    <span className="font-caption text-caption text-on-surface-variant">
                      {prod.sold} cái đã bán
                    </span>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="font-label-md text-label-md font-semibold text-primary tabular-nums">
                      {formatVNDShort(prod.revenue)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-[100] bg-on-surface/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-surface-container-lowest rounded-xl shadow-2xl max-w-lg w-full p-6 space-y-5 border border-outline-variant/30"
          >
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
              <div>
                <span className="font-caption text-caption uppercase tracking-widest text-secondary">
                  Chi tiết đơn hàng
                </span>
                <h3 className="font-headline-sm text-headline-sm font-bold text-primary font-mono">
                  {selectedOrder.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-full hover:bg-surface-container text-outline"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-2 text-body-sm bg-surface-container-low p-4 rounded-lg">
              <p>
                <span className="text-outline">Khách hàng:</span>{" "}
                <strong>{selectedOrder.customerName}</strong> ({selectedOrder.customerPhone})
              </p>
              <p>
                <span className="text-outline">Địa chỉ:</span> {selectedOrder.shippingAddress},{" "}
                {selectedOrder.city}
              </p>
              <p>
                <span className="text-outline">Thanh toán:</span> {selectedOrder.paymentLabel} •{" "}
                {selectedOrder.date}
              </p>
              {selectedOrder.note && (
                <p>
                  <span className="text-outline">Ghi chú:</span> {selectedOrder.note}
                </p>
              )}
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar">
              {selectedOrder.items.map((it, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-3 p-2 rounded border border-outline-variant/20"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <SafeImage
                      src={it.image}
                      alt={it.name}
                      className="w-10 h-12 rounded object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-body-sm font-medium text-on-surface truncate">{it.name}</p>
                      <p className="text-caption text-outline">
                        Size {it.size} • {it.colorName} • x{it.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="text-body-sm font-semibold text-primary tabular-nums shrink-0">
                    {formatVND(it.price * it.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-outline-variant/20">
              <div>
                <span className="text-caption text-outline block">Cập nhật trạng thái đơn</span>
                <select
                  value={
                    orders.find((o) => o.id === selectedOrder.id)?.status || selectedOrder.status
                  }
                  onChange={async (e) => {
                    const nextStatus = e.target.value as OrderStatus;
                    const updated = await updateOrderStatus(selectedOrder.id, nextStatus);
                    if (updated) {
                      setSelectedOrder(updated);
                      loadStats();
                    }
                  }}
                  className="mt-1 h-9 px-3 rounded-lg bg-surface-container-low text-body-sm font-medium text-on-surface focus:ring-1 focus:ring-primary outline-none"
                >
                  {[selectedOrder.status, ...NEXT_STATUS[selectedOrder.status]].map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
              <div className="text-right">
                <span className="text-caption text-outline block">Tổng thanh toán</span>
                <span className="text-headline-sm font-bold text-primary tabular-nums">
                  {formatVND(selectedOrder.total)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
