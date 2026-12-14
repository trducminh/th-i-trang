/**
 * REST API cho K&M Fashion: đọc/ghi database web_thoi_trang_ai (schema tiếng Việt).
 * Ánh xạ các bảng san_pham, bien_the_san_pham, don_hang, khach_hang... sang
 * kiểu dữ liệu giao diện đang dùng (src/types.ts).
 */
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { Router, type Request, type Response, type NextFunction } from "express";
import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool } from "./db";
import { appUrl, mailConfigured, sendMail } from "./mail";
import { COLLECTIONS, HERO_SLIDES, LOOK_SETS } from "./content";
import {
  ADMIN_COOKIE,
  CUSTOMER_COOKIE,
  HttpError,
  assertNotLocked,
  clearAuthCookie,
  clearLoginFailures,
  isResetTokenValid,
  peekResetToken,
  readPayToken,
  signPayToken,
  signResetToken,
  hashPassword,
  rateLimit,
  readAuth,
  recordLoginFailure,
  requireAdmin,
  requireCustomer,
  setAuthCookie,
  verifyPassword,
  type RoleKey,
} from "./auth";

type Row = RowDataPacket & Record<string, any>;
type Conn = PoolConnection | typeof pool;

export const UPLOAD_DIR = path.resolve(process.cwd(), "uploads");

/* ======================= Helpers ======================= */

const bool = (v: unknown) => v === 1 || v === true || v === "1";
const opt = <T>(v: T | null | undefined) => (v === null || v === undefined ? undefined : v);
const parseJson = <T>(v: unknown, fallback: T): T => {
  if (v === null || v === undefined) return fallback;
  if (typeof v === "string") {
    try {
      return JSON.parse(v) as T;
    } catch {
      return fallback;
    }
  }
  return v as T;
};

/** ma_san_pham (INT) <-> id giao diện ("P01") */
export const toPid = (n: number) => `P${String(n).padStart(2, "0")}`;
export const fromPid = (id: string) => Number(String(id).replace(/\D/g, ""));

export const PHONE_RE = /^(0|\+84)\d{9,10}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type CategoryKey = "ao-blazer" | "quan-tay" | "vay-dam" | "trang-suc" | "kinh-mat" | "tui-xach" | "phu-kien";

function categoryKeyOf(name: string): CategoryKey {
  const n = name.toLowerCase();
  if (/quần|trouser/.test(n)) return "quan-tay";
  if (/váy|đầm|dress/.test(n)) return "vay-dam";
  if (/trang sức|jewel/.test(n)) return "trang-suc";
  if (/kính/.test(n)) return "kinh-mat";
  if (/túi/.test(n)) return "tui-xach";
  if (/áo|blazer|sơ mi/.test(n)) return "ao-blazer";
  return "phu-kien";
}
const filterGroupOf = (k: CategoryKey) =>
  k === "ao-blazer" || k === "vay-dam" ? "ao-dam" : k === "quan-tay" ? "quan-tay" : "phu-kien";

type CollectionTag = "ss25" | "fw24" | "capsule" | "evening";
const collectionText = (tag: string) => {
  const c = COLLECTIONS.find((x) => x.category === tag);
  return c ? `${c.title} (${c.seasonBadge})` : null;
};
function collectionTagOf(text: string | null): CollectionTag {
  if (!text) return "capsule";
  const found = COLLECTIONS.find((c) => text.toLowerCase().includes(c.title.toLowerCase()));
  if (found) return found.category as CollectionTag;
  const t = text.toLowerCase();
  if (/xuân|hè|ss25/.test(t)) return "ss25";
  if (/thu|đông|fw24/.test(t)) return "fw24";
  if (/evening|dạ|silk/.test(t)) return "evening";
  return "capsule";
}

/** Bảng bien_the_san_pham chỉ lưu tên màu, mã màu được suy ra từ tên. */
function colorHex(name: string): string {
  const n = name.toLowerCase();
  const rules: Array<[RegExp, string]> = [
    [/ngọc lục bảo|xanh ngọc/, "#1F5E4A"],
    [/xanh rêu|rêu/, "#2F5D50"],
    [/hoa nhí|xanh/, "#4C6A4F"],
    [/đen/, "#1A1A1A"],
    [/xám|than|charcoal/, "#6B6B68"],
    [/đỏ rượu|vang/, "#7B1E2B"],
    [/đỏ/, "#B3202A"],
    [/camel/, "#B08A5A"],
    [/cognac/, "#8B5A2B"],
    [/sô-cô-la|socola/, "#5A3E2B"],
    [/nâu|havana|đồi mồi/, "#755940"],
    [/vàng 18k|vàng kim/, "#D4AF37"],
    [/vàng/, "#D9A441"],
    [/be|kem|yến mạch|cát/, "#E8E2D5"],
    [/trắng|ngà|ivory|ngọc trai|mộc/, "#F4F1EA"],
  ];
  return rules.find(([r]) => r.test(n))?.[1] || "#9A9A96";
}

export const ORDER_STATUS_FROM_DB: Record<string, string> = {
  "Cho xac nhan": "Chờ xác nhận",
  "Dang chuan bi": "Đang chuẩn bị",
  "Dang giao hang": "Đang giao hàng",
  "Hoan thanh": "Hoàn thành",
  "Da huy": "Đã hủy",
};
const ORDER_STATUS_TO_DB = Object.fromEntries(
  Object.entries(ORDER_STATUS_FROM_DB).map(([k, v]) => [v, k])
);
/** Luồng trạng thái hợp lệ (theo mã trong DB). */
export const ORDER_FLOW: Record<string, string[]> = {
  "Cho xac nhan": ["Dang chuan bi", "Dang giao hang", "Da huy"],
  "Dang chuan bi": ["Dang giao hang", "Da huy"],
  "Dang giao hang": ["Hoan thanh", "Da huy"],
  "Hoan thanh": [],
  "Da huy": [],
};

const PAYMENT_TO_DB: Record<string, string> = {
  cod: "COD",
  vietqr: "VietQR",
  card: "The Quoc Te",
  ewallet: "Vi dien tu",
};
const PAYMENT_FROM_DB: Record<string, { key: string; label: string }> = {
  COD: { key: "cod", label: "COD" },
  VietQR: { key: "vietqr", label: "VietQR" },
  "The Quoc Te": { key: "card", label: "Thẻ Quốc Tế" },
  "Vi dien tu": { key: "ewallet", label: "Ví điện tử" },
};
const PAYMENT_STATUS_FROM_DB: Record<string, string> = {
  "Cho thanh toan": "Chờ thanh toán",
  "Thanh cong": "Đã thanh toán",
  "That bai": "Thất bại",
  "Hoan tien": "Hoàn tiền",
};

const TIER_LABEL: Record<string, string> = {
  "Tieu chuan": "Thành viên Tiêu chuẩn",
  Bac: "Thành viên Bạc",
  Vang: "Thành viên Vàng",
  VIP: "Thành viên VIP",
};
/** Hạng thành viên theo tổng điểm tích lũy. */
export const tierOf = (points: number) =>
  points >= 2000 ? "VIP" : points >= 1000 ? "Vang" : points >= 300 ? "Bac" : "Tieu chuan";
/** 1 điểm cho mỗi 10.000đ của đơn hoàn thành. */
export const pointsOf = (total: number) => Math.floor(total / 10_000);

const ROLE_INFO: Record<RoleKey, { db: string; badge: string; title: string }> = {
  super_admin: { db: "Super Admin", badge: "Super Admin", title: "Chủ sở hữu hệ thống (Owner & Founder)" },
  inventory: { db: "Quan ly kho", badge: "Quản lý kho & Vải", title: "Quản lý kho & Vải may đo (Inventory Lead)" },
  orders: { db: "Nhan vien don hang", badge: "Nhân viên đơn hàng", title: "Nhân viên xử lý đơn hàng & Giao nhận" },
  stylist: { db: "Tu van vien", badge: "Tư vấn viên", title: "Tư vấn viên phong cách (Stylist)" },
};
export function roleKeyOf(text: string): RoleKey {
  const t = (text || "").toLowerCase();
  if (/super|owner|chủ sở hữu|quản trị cấp cao/.test(t)) return "super_admin";
  if (/kho|inventory/.test(t)) return "inventory";
  if (/đơn|don hang|order/.test(t)) return "orders";
  return "stylist";
}

const ddmmyyyy = (dt: string) => {
  const [y, m, d] = String(dt).slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
};
const ddmmHHmm = (dt: string) => {
  const [d, t = ""] = String(dt).split(" ");
  const [, mm, dd] = d.split("-");
  return `${dd}/${mm} ${t.slice(0, 5)}`;
};
const initialsOf = (name: string) => {
  const parts = name.trim().split(/\s+/);
  return parts.length >= 2
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    : name.slice(0, 2).toUpperCase();
};

async function nextNumber(conn: Conn, table: string, col: string, prefix: string, start: number) {
  const [rows] = await conn.query<Row[]>(
    `SELECT MAX(CAST(SUBSTRING(${col}, ?) AS UNSIGNED)) AS maxNo FROM ${table} WHERE ${col} LIKE ?`,
    [prefix.length + 1, `${prefix}%`]
  );
  return (Number(rows[0]?.maxNo) || start - 1) + 1;
}

/* ======================= Sản phẩm ======================= */

/** Số lượng đã bán của từng sản phẩm, tính từ các đơn đã hoàn thành. */
async function getSoldCounts(conn: Conn) {
  const [rows] = await conn.query<Row[]>(
    `SELECT COALESCE(bt.ma_san_pham, sp.ma_san_pham) AS pid, SUM(ct.so_luong) AS sold
       FROM chi_tiet_don_hang ct
       JOIN don_hang dh ON dh.ma_don_hang = ct.ma_don_hang AND dh.trang_thai_don_hang = 'Hoan thanh'
       LEFT JOIN bien_the_san_pham bt ON bt.ma_bien_the = ct.ma_bien_the
       LEFT JOIN san_pham sp ON sp.ma_sku = ct.ma_sku
      GROUP BY pid`
  );
  return new Map(rows.filter((r) => r.pid !== null).map((r) => [Number(r.pid), Number(r.sold)]));
}

async function getProducts(conn: Conn = pool) {
  const [rows] = await conn.query<Row[]>(
    `SELECT sp.*, dm.ten_danh_muc, th.ten_thuong_hieu
       FROM san_pham sp
       JOIN danh_muc dm ON dm.ma_danh_muc = sp.ma_danh_muc
       LEFT JOIN thuong_hieu th ON th.ma_thuong_hieu = sp.ma_thuong_hieu
      ORDER BY sp.ngay_tao DESC, sp.ma_san_pham DESC`
  );
  const [variants] = await conn.query<Row[]>(
    "SELECT * FROM bien_the_san_pham ORDER BY ma_san_pham, ma_bien_the"
  );
  const [reviews] = await conn.query<Row[]>(
    "SELECT ma_san_pham, AVG(so_sao) AS diem, COUNT(*) AS so_luong FROM danh_gia_san_pham GROUP BY ma_san_pham"
  );
  const sold = await getSoldCounts(conn);
  const reviewBy = new Map(reviews.map((r) => [Number(r.ma_san_pham), r]));
  const variantsBy = new Map<number, Row[]>();
  for (const v of variants) {
    const list = variantsBy.get(Number(v.ma_san_pham)) || [];
    list.push(v);
    variantsBy.set(Number(v.ma_san_pham), list);
  }
  const bestsellerRank = new Map(
    rows
      .filter((r) => bool(r.ban_chay))
      .sort((a, b) => (sold.get(Number(b.ma_san_pham)) || 0) - (sold.get(Number(a.ma_san_pham)) || 0))
      .map((r, i) => [Number(r.ma_san_pham), i + 1])
  );

  return rows.map((r) => {
    const id = Number(r.ma_san_pham);
    const vs = variantsBy.get(id) || [];
    const sizes = [...new Set(vs.map((v) => String(v.kich_co)))];
    const colorNames = [...new Set(vs.map((v) => String(v.mau_sac)))];
    const stock = vs.reduce((s, v) => s + Number(v.so_luong_ton), 0);
    const key = categoryKeyOf(r.ten_danh_muc);
    const group = filterGroupOf(key);
    const price = Number(r.gia_ban);
    const original = r.gia_goc === null ? undefined : Number(r.gia_goc);
    const rv = reviewBy.get(id);
    const gallery = parseJson<string[]>(r.bo_suu_tap_anh, []);
    return {
      id: toPid(id),
      sku: r.ma_sku,
      name: r.ten_san_pham,
      brand: r.ten_thuong_hieu || "K&M Fashion",
      category: key,
      categoryLabel: r.ten_danh_muc,
      filterGroup: group,
      collectionTag: collectionTagOf(r.bo_suu_tap),
      price,
      originalPrice: original && original > price ? original : undefined,
      discountBadge:
        original && original > price ? `-${Math.round(((original - price) / original) * 100)}%` : undefined,
      badge: opt(r.nhan_san_pham),
      isNew: bool(r.san_pham_moi),
      isBestseller: bool(r.ban_chay),
      bestsellerRank: bestsellerRank.get(id),
      bestsellerTab: group === "phu-kien" ? "accessories" : "women",
      soldCount: sold.get(id) || 0,
      stock,
      maxStock: Math.max(stock, 50),
      rating: rv ? Math.round(Number(rv.diem) * 10) / 10 : 5,
      reviewCount: rv ? Number(rv.so_luong) : 0,
      material: r.chat_lieu || r.chi_tiet_vai || "",
      description: r.mo_ta || "",
      image: r.anh_chinh,
      gallery: gallery.length ? gallery : [r.anh_chinh],
      sizes,
      colors: colorNames.map((name) => ({ name, hex: colorHex(name) })),
      variants: vs.map((v) => ({ size: String(v.kich_co), color: String(v.mau_sac), stock: Number(v.so_luong_ton) })),
      active: bool(r.dang_kinh_doanh),
      createdAt: String(r.ngay_tao).slice(0, 10),
    };
  });
}

type ApiProduct = Awaited<ReturnType<typeof getProducts>>[number];

async function getProduct(id: number, conn: Conn = pool) {
  return (await getProducts(conn)).find((p) => p.id === toPid(id)) || null;
}

/** Lọc, sắp xếp, phân trang danh sách sản phẩm phía server. */
export function queryProducts(all: ApiProduct[], q: Record<string, unknown>) {
  const str = (k: string) => (typeof q[k] === "string" ? (q[k] as string).trim() : "");
  const keyword = str("q").toLowerCase();
  const group = str("group");
  const category = str("category");
  const sizes = str("size").split(",").filter(Boolean);
  const color = str("color").toLowerCase();
  const min = Number(str("min")) || 0;
  const max = Number(str("max")) || Number.POSITIVE_INFINITY;
  const pageSize = Math.min(48, Math.max(1, Number(str("limit")) || 8));
  let list = all.filter(
    (p) =>
      p.active &&
      (!keyword || [p.name, p.sku, p.material, p.categoryLabel, p.description].some((s) => (s || "").toLowerCase().includes(keyword))) &&
      (!group || p.filterGroup === group) &&
      (!category || p.category === category) &&
      (!sizes.length || sizes.some((s) => p.sizes.includes(s))) &&
      (!color || p.colors.some((c) => c.name.toLowerCase().includes(color))) &&
      p.price >= min &&
      p.price <= max
  );
  const sort = str("sort");
  if (sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
  else if (sort === "rating") list = [...list].sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
  else if (sort === "bestseller") list = [...list].sort((a, b) => b.soldCount - a.soldCount);
  else list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
  const page = Math.min(totalPages, Math.max(1, Number(str("page")) || 1));
  return { items: list.slice((page - 1) * pageSize, page * pageSize), total: list.length, page, pageSize, totalPages };
}

async function resolveCategoryId(conn: Conn, key: string, label?: string) {
  const [rows] = await conn.query<Row[]>("SELECT * FROM danh_muc ORDER BY ma_danh_muc_cha IS NULL, ma_danh_muc");
  const byLabel = label && rows.find((r) => r.ten_danh_muc === label);
  if (byLabel) return Number(byLabel.ma_danh_muc);
  const byKey = rows.find((r) => r.ma_danh_muc_cha !== null && categoryKeyOf(r.ten_danh_muc) === key);
  if (byKey) return Number(byKey.ma_danh_muc);
  throw new HttpError(400, `Không tìm thấy danh mục phù hợp cho "${label || key}".`);
}

async function resolveBrandId(conn: Conn, name?: string) {
  const brand = (name || "K&M Fashion").trim();
  const [rows] = await conn.query<Row[]>("SELECT ma_thuong_hieu FROM thuong_hieu WHERE ten_thuong_hieu = ?", [brand]);
  if (rows[0]) return Number(rows[0].ma_thuong_hieu);
  const [res] = await conn.query<ResultSetHeader>(
    "INSERT INTO thuong_hieu (ten_thuong_hieu, quoc_gia) VALUES (?, 'Việt Nam')",
    [brand]
  );
  return res.insertId;
}

/**
 * Đồng bộ biến thể (size × màu). Tồn kho: `variants` đặt riêng từng biến thể,
 * còn `stock` (tổng) thì chia đều cho các biến thể.
 */
async function syncVariants(
  conn: Conn,
  productId: number,
  opts: { sizes?: string[]; colors?: string[]; stock?: number; variants?: Array<{ size: string; color: string; stock: number }> }
) {
  const [current] = await conn.query<Row[]>(
    "SELECT * FROM bien_the_san_pham WHERE ma_san_pham = ? ORDER BY ma_bien_the",
    [productId]
  );
  const sizes = opts.sizes ?? [...new Set(current.map((v) => String(v.kich_co)))];
  const colors = opts.colors ?? [...new Set(current.map((v) => String(v.mau_sac)))];
  if (sizes.length === 0 || colors.length === 0) return;
  const combos = sizes.flatMap((s) => colors.map((c) => [s, c] as const));
  const keyOf = (s: string, c: string) => `${s}|${c}`;
  const wanted = new Set(combos.map(([s, c]) => keyOf(s, c)));

  if (opts.sizes || opts.colors) {
    const remove = current.filter((v) => !wanted.has(keyOf(v.kich_co, v.mau_sac))).map((v) => v.ma_bien_the);
    if (remove.length) await conn.query("DELETE FROM bien_the_san_pham WHERE ma_bien_the IN (?)", [remove]);
    const existing = new Set(current.map((v) => keyOf(v.kich_co, v.mau_sac)));
    for (const [s, c] of combos) {
      if (!existing.has(keyOf(s, c))) {
        await conn.query(
          "INSERT INTO bien_the_san_pham (ma_san_pham, kich_co, mau_sac, so_luong_ton, dang_con_hang) VALUES (?, ?, ?, 0, 0)",
          [productId, s, c]
        );
      }
    }
  }

  const setQty = (s: string, c: string, qty: number) =>
    conn.query(
      "UPDATE bien_the_san_pham SET so_luong_ton = ?, dang_con_hang = ? WHERE ma_san_pham = ? AND kich_co = ? AND mau_sac = ?",
      [qty, qty > 0 ? 1 : 0, productId, s, c]
    );

  if (opts.variants) {
    for (const v of opts.variants) {
      if (wanted.has(keyOf(v.size, v.color))) await setQty(v.size, v.color, Math.max(0, Math.floor(Number(v.stock) || 0)));
    }
  } else if (opts.stock !== undefined) {
    const total = Math.max(0, Math.floor(opts.stock));
    const base = Math.floor(total / combos.length);
    let rem = total - base * combos.length;
    for (const [s, c] of combos) await setQty(s, c, base + (rem-- > 0 ? 1 : 0));
  }
}

async function withTransaction<T>(fn: (conn: PoolConnection) => Promise<T>): Promise<T> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/* ======================= Đơn hàng ======================= */

async function getOrders(conn: Conn = pool, where = "", params: unknown[] = []) {
  const [orders] = await conn.query<Row[]>(
    `SELECT dh.*, kh.email AS email_khach
       FROM don_hang dh
       LEFT JOIN khach_hang kh ON kh.ma_khach_hang = dh.ma_khach_hang
       ${where}
      ORDER BY dh.ngay_dat DESC, dh.ma_don_hang DESC`,
    params
  );
  if (orders.length === 0) return [];
  const ids = orders.map((o) => o.ma_don_hang);
  const [items] = await conn.query<Row[]>(
    `SELECT ct.*,
            COALESCE(bt.ma_san_pham, sp2.ma_san_pham) AS ma_sp,
            COALESCE(sp.anh_chinh, sp2.anh_chinh)     AS anh
       FROM chi_tiet_don_hang ct
       LEFT JOIN bien_the_san_pham bt ON bt.ma_bien_the = ct.ma_bien_the
       LEFT JOIN san_pham sp  ON sp.ma_san_pham = bt.ma_san_pham
       LEFT JOIN san_pham sp2 ON sp2.ma_sku = ct.ma_sku
      WHERE ct.ma_don_hang IN (?)
      ORDER BY ct.ma_chi_tiet`,
    [ids]
  );
  const [payments] = await conn.query<Row[]>(
    "SELECT * FROM thanh_toan WHERE ma_don_hang IN (?) ORDER BY ma_thanh_toan",
    [ids]
  );
  const payBy = new Map(payments.map((p) => [p.ma_don_hang, p])); // lần thanh toán gần nhất

  return orders.map((o) => {
    const address = String(o.dia_chi_giao_hang || "");
    const parts = address.split(",").map((s) => s.trim()).filter(Boolean);
    const payRow = payBy.get(o.ma_don_hang);
    const pay = PAYMENT_FROM_DB[payRow?.phuong_thuc_thanh_toan] || PAYMENT_FROM_DB.COD;
    return {
      id: o.ma_don_hang,
      customerId: opt(o.ma_khach_hang),
      customerName: o.ten_nguoi_nhan,
      customerInitials: initialsOf(o.ten_nguoi_nhan),
      customerPhone: o.so_dien_thoai,
      customerEmail: opt(o.email_khach),
      shippingAddress: parts.length > 1 ? parts.slice(0, -1).join(", ") : address,
      city: parts.length > 1 ? parts[parts.length - 1] : "",
      note: opt(o.ghi_chu),
      date: ddmmHHmm(o.ngay_dat),
      createdAt: String(o.ngay_dat),
      paymentMethod: pay.key,
      paymentLabel: pay.label,
      paymentStatus: PAYMENT_STATUS_FROM_DB[payRow?.trang_thai] || "Chờ thanh toán",
      subtotal: Number(o.tam_tinh),
      discount: Number(o.so_tien_giam) || 0,
      shippingFee: Number(o.phi_van_chuyen) || 0,
      total: Number(o.tong_tien),
      status: ORDER_STATUS_FROM_DB[o.trang_thai_don_hang] || o.trang_thai_don_hang,
      items: items
        .filter((i) => i.ma_don_hang === o.ma_don_hang)
        .map((i) => ({
          productId: i.ma_sp ? toPid(Number(i.ma_sp)) : "",
          name: i.ten_san_pham,
          sku: i.ma_sku || "",
          size: i.kich_co,
          colorName: i.mau_sac,
          quantity: Number(i.so_luong),
          price: Number(i.don_gia),
          image: i.anh || "",
        })),
    };
  });
}

const getOrder = async (id: string, conn: Conn = pool) =>
  (await getOrders(conn, "WHERE dh.ma_don_hang = ?", [id]))[0] || null;

const VALID_COUPON_SQL = `dang_hoat_dong = 1
  AND (ngay_bat_dau IS NULL OR ngay_bat_dau <= NOW())
  AND (ngay_ket_thuc IS NULL OR ngay_ket_thuc >= NOW())
  AND (gioi_han_luot_dung IS NULL OR da_su_dung < gioi_han_luot_dung)`;

const couponValue = (r: Row) =>
  r.loai_giam === "so_tien"
    ? { type: "amount" as const, percent: 0, amount: Number(r.gia_tri_giam) }
    : { type: "percent" as const, percent: Number(r.gia_tri_giam), amount: 0 };

async function getCoupons() {
  const [rows] = await pool.query<Row[]>(`SELECT * FROM ma_giam_gia WHERE ${VALID_COUPON_SQL} ORDER BY ma_khuyen_mai`);
  return rows.map((r) => ({
    code: r.ma_code,
    description: r.mo_ta || "",
    ...couponValue(r),
    minOrder: Number(r.don_toi_thieu) || 0,
    maxDiscount: r.giam_toi_da === null ? null : Number(r.giam_toi_da),
  }));
}

function mapCouponAdmin(r: Row) {
  return {
    id: Number(r.ma_khuyen_mai),
    code: r.ma_code,
    description: r.mo_ta || "",
    ...couponValue(r),
    minOrder: Number(r.don_toi_thieu) || 0,
    maxDiscount: r.giam_toi_da === null ? null : Number(r.giam_toi_da),
    usageLimit: r.gioi_han_luot_dung === null ? null : Number(r.gioi_han_luot_dung),
    used: Number(r.da_su_dung) || 0,
    startsAt: r.ngay_bat_dau ? String(r.ngay_bat_dau).slice(0, 10) : null,
    endsAt: r.ngay_ket_thuc ? String(r.ngay_ket_thuc).slice(0, 10) : null,
    active: bool(r.dang_hoat_dong),
  };
}

/**
 * Đổi trạng thái đơn theo luồng hợp lệ. Hủy: cộng lại tồn kho và lượt mã giảm giá.
 * Hoàn thành: xác nhận thanh toán, cộng điểm và cập nhật hạng thành viên.
 */
async function changeOrderStatus(conn: PoolConnection, orderId: string, nextDb: string) {
  const [rows] = await conn.query<Row[]>("SELECT * FROM don_hang WHERE ma_don_hang = ? FOR UPDATE", [orderId]);
  const o = rows[0];
  if (!o) throw new HttpError(404, "Không tìm thấy đơn hàng.");
  const cur = o.trang_thai_don_hang as string;
  if (cur === nextDb) return;
  if (!ORDER_FLOW[cur]?.includes(nextDb)) {
    throw new HttpError(
      409,
      `Không thể chuyển đơn từ "${ORDER_STATUS_FROM_DB[cur]}" sang "${ORDER_STATUS_FROM_DB[nextDb]}".`
    );
  }
  await conn.query("UPDATE don_hang SET trang_thai_don_hang = ? WHERE ma_don_hang = ?", [nextDb, orderId]);

  if (nextDb === "Da huy") {
    const [lines] = await conn.query<Row[]>(
      "SELECT ma_bien_the, so_luong FROM chi_tiet_don_hang WHERE ma_don_hang = ? AND ma_bien_the IS NOT NULL",
      [orderId]
    );
    for (const l of lines) {
      await conn.query(
        "UPDATE bien_the_san_pham SET so_luong_ton = so_luong_ton + ?, dang_con_hang = 1 WHERE ma_bien_the = ?",
        [l.so_luong, l.ma_bien_the]
      );
    }
    if (o.ma_khuyen_mai !== null) {
      await conn.query(
        "UPDATE ma_giam_gia SET da_su_dung = GREATEST(da_su_dung - 1, 0) WHERE ma_khuyen_mai = ?",
        [o.ma_khuyen_mai]
      );
    }
    await conn.query(
      `UPDATE thanh_toan SET trang_thai = IF(trang_thai = 'Thanh cong', 'Hoan tien', 'That bai')
        WHERE ma_don_hang = ?`,
      [orderId]
    );
  }

  if (nextDb === "Hoan thanh") {
    await conn.query(
      `UPDATE thanh_toan SET trang_thai = 'Thanh cong', thoi_gian_thanh_toan = COALESCE(thoi_gian_thanh_toan, NOW())
        WHERE ma_don_hang = ? AND trang_thai = 'Cho thanh toan'`,
      [orderId]
    );
    if (o.ma_khach_hang) {
      const [ks] = await conn.query<Row[]>(
        "SELECT diem_tich_luy FROM khach_hang WHERE ma_khach_hang = ? FOR UPDATE",
        [o.ma_khach_hang]
      );
      if (ks[0]) {
        const points = (Number(ks[0].diem_tich_luy) || 0) + pointsOf(Number(o.tong_tien));
        await conn.query("UPDATE khach_hang SET diem_tich_luy = ?, hang_thanh_vien = ? WHERE ma_khach_hang = ?", [
          points,
          tierOf(points),
          o.ma_khach_hang,
        ]);
      }
    }
  }
}

/* ======================= Quản trị & khách hàng ======================= */

const onlineAdmins = new Set<string>();

function mapAdmin(r: Row) {
  const key = roleKeyOf(r.vai_tro);
  const info = ROLE_INFO[key];
  return {
    id: r.ma_quan_tri,
    uuid: String(r.ma_quan_tri).toUpperCase(),
    name: r.ho_ten,
    email: r.email,
    phone: r.so_dien_thoai || "",
    roleTitle: info.title,
    roleBadge: info.badge,
    roleKey: key,
    branch: r.chi_nhanh || "K&M Atelier",
    joinedAt: ddmmyyyy(r.ngay_tao),
    lastLogin: r.lan_dang_nhap_cuoi ? new Date(String(r.lan_dang_nhap_cuoi).replace(" ", "T")).toLocaleString("vi-VN") : "—",
    ipAddress: r.ip_dang_nhap_cuoi || "—",
    avatar: r.anh_dai_dien || "",
    active: bool(r.trang_thai_hoat_dong),
    online: onlineAdmins.has(r.ma_quan_tri),
    isOwner: key === "super_admin",
  };
}

async function getAdmins() {
  const [rows] = await pool.query<Row[]>("SELECT * FROM tai_khoan_quan_tri ORDER BY ngay_tao, ma_quan_tri");
  return rows.map(mapAdmin);
}
const getAdmin = async (id: string) => (await getAdmins()).find((a) => a.id === id) || null;

function parseMeasurements(r: Row) {
  const n = r.ghi_chu || "";
  const grab = (col: string, re: RegExp, unit: string) => {
    if (r[col] !== null && r[col] !== undefined) return `${r[col]} ${unit}`;
    const m = n.match(re);
    return m ? `${m[1]} ${unit}` : "";
  };
  return {
    height: grab("chieu_cao", /cao\s*(\d+)\s*cm/i, "cm"),
    weight: grab("can_nang", /nặng\s*(\d+)\s*kg/i, "kg"),
    bust: grab("vong_nguc", /ngực\s*(\d+)/i, "cm"),
    waist: grab("vong_eo", /eo\s*(\d+)/i, "cm"),
    hip: grab("vong_mong", /mông\s*(\d+)/i, "cm"),
  };
}

async function getCustomerProfile(customerId: string) {
  const [rows] = await pool.query<Row[]>(
    `SELECT kh.*, hs.ghi_chu, hs.chieu_cao, hs.can_nang, hs.vong_nguc, hs.vong_eo, hs.vong_mong
       FROM khach_hang kh
       LEFT JOIN ho_so_phong_cach hs ON hs.ma_khach_hang = kh.ma_khach_hang
      WHERE kh.ma_khach_hang = ?`,
    [customerId]
  );
  const r = rows[0];
  if (!r) return null;
  const [favs] = await pool.query<Row[]>(
    "SELECT ma_san_pham FROM yeu_thich WHERE ma_khach_hang = ? ORDER BY ngay_tao",
    [customerId]
  );
  return {
    profile: {
      id: r.ma_khach_hang,
      name: r.ho_ten,
      email: r.email,
      phone: r.so_dien_thoai || "",
      tier: TIER_LABEL[r.hang_thanh_vien] || r.hang_thanh_vien,
      points: Number(r.diem_tich_luy) || 0,
      measurements: parseMeasurements(r),
    },
    wishlist: favs.map((f) => toPid(Number(f.ma_san_pham))),
  };
}

/* ======================= Giỏ hàng của thành viên ======================= */

interface CartLineInput {
  productId: string;
  size: string;
  colorName: string;
  quantity: number;
  lookSetId?: string;
}

const cartIdOf = async (conn: Conn, customerId: string) => {
  const [rows] = await conn.query<Row[]>(
    "SELECT ma_gio_hang FROM gio_hang WHERE ma_khach_hang = ? ORDER BY ngay_tao, ma_gio_hang LIMIT 1",
    [customerId]
  );
  return (rows[0]?.ma_gio_hang as string) || null;
};

/** Trả về các dòng giỏ theo kiểu CartItem của giao diện, giá lấy từ DB. */
async function getCart(customerId: string) {
  const cartId = await cartIdOf(pool, customerId);
  if (!cartId) return [];
  const [rows] = await pool.query<Row[]>(
    `SELECT ct.so_luong, ct.ma_bo_phoi, bt.ma_san_pham, bt.kich_co, bt.mau_sac
       FROM chi_tiet_gio_hang ct JOIN bien_the_san_pham bt ON bt.ma_bien_the = ct.ma_bien_the
      WHERE ct.ma_gio_hang = ? ORDER BY ct.ma_chi_tiet_gio_hang`,
    [cartId]
  );
  if (!rows.length) return [];
  const byId = new Map((await getProducts()).map((p) => [p.id, p]));
  return rows.flatMap((r) => {
    const p = byId.get(toPid(Number(r.ma_san_pham)));
    if (!p?.active) return [];
    const look = r.ma_bo_phoi ? LOOK_SETS.find((l) => l.id === r.ma_bo_phoi) : undefined;
    return [
      {
        key: `${p.id}-${r.kich_co}-${r.mau_sac}${look ? `-${look.id}` : ""}`,
        productId: p.id,
        sku: p.sku,
        name: p.name,
        subtitle: look ? `Trọn bộ ${look.title} (-10%)` : `${p.material} • ${p.brand}`,
        image: p.image,
        size: String(r.kich_co),
        colorName: String(r.mau_sac),
        colorHex: colorHex(String(r.mau_sac)),
        price: look ? Math.round(p.price * 0.9) : p.price,
        quantity: Number(r.so_luong),
        lookSetId: look?.id,
      },
    ];
  });
}

/**
 * Lưu giỏ vào DB. "replace": thay toàn bộ. "merge" (lúc đăng nhập): giữ món đã lưu, dòng trùng
 * lấy số lượng lớn hơn để đăng nhập lại không làm giỏ tăng gấp đôi. Số lượng không vượt tồn kho.
 */
async function saveCart(customerId: string, input: unknown, mode: "replace" | "merge") {
  const items: CartLineInput[] = (Array.isArray(input) ? input : []).slice(0, 100);
  await withTransaction(async (conn) => {
    // Khóa dòng khách hàng để hai yêu cầu cùng lúc không tạo hai giỏ
    await conn.query("SELECT ma_khach_hang FROM khach_hang WHERE ma_khach_hang = ? FOR UPDATE", [customerId]);
    let cartId = await cartIdOf(conn, customerId);
    if (!cartId) {
      cartId = `GH-${crypto.randomUUID()}`;
      await conn.query("INSERT INTO gio_hang (ma_gio_hang, ma_phien, ma_khach_hang) VALUES (?, ?, ?)", [cartId, cartId, customerId]);
    }
    if (mode === "replace") await conn.query("DELETE FROM chi_tiet_gio_hang WHERE ma_gio_hang = ?", [cartId]);
    for (const it of items) {
      const qty = Math.min(99, Math.floor(Number(it?.quantity)));
      if (!(qty >= 1)) continue;
      const [[v]] = await conn.query<Row[]>(
        `SELECT bt.ma_bien_the, bt.so_luong_ton FROM bien_the_san_pham bt JOIN san_pham sp ON sp.ma_san_pham = bt.ma_san_pham
          WHERE bt.ma_san_pham = ? AND bt.kich_co = ? AND bt.mau_sac = ? AND sp.dang_kinh_doanh = 1`,
        [fromPid(it.productId), String(it.size), String(it.colorName)]
      );
      if (!v || Number(v.so_luong_ton) < 1) continue;
      const look = it.lookSetId ? LOOK_SETS.find((l) => l.id === it.lookSetId) : undefined;
      const lookId = look?.items.some((x) => x.productId === toPid(fromPid(it.productId))) ? look.id : "";
      await conn.query(
        `INSERT INTO chi_tiet_gio_hang (ma_gio_hang, ma_bien_the, ma_bo_phoi, so_luong) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE so_luong = GREATEST(so_luong, VALUES(so_luong))`,
        [cartId, v.ma_bien_the, lookId, Math.min(qty, Number(v.so_luong_ton))]
      );
    }
  });
  return getCart(customerId);
}

export async function getCustomerMeasurementsText(customerId: string) {
  const data = await getCustomerProfile(customerId);
  if (!data) return "";
  const m = data.profile.measurements;
  const parts = [
    m.height && `chiều cao ${m.height}`,
    m.weight && `cân nặng ${m.weight}`,
    m.bust && `vòng ngực ${m.bust}`,
    m.waist && `vòng eo ${m.waist}`,
    m.hip && `vòng mông ${m.hip}`,
  ].filter(Boolean);
  return parts.length ? `Khách hàng ${data.profile.name}: ${parts.join(", ")}.` : "";
}

export async function getStylistCatalog() {
  return (await getProducts()).filter((p) => p.active);
}

/* ======================= Nội dung trình bày & thống kê ======================= */

async function getRevenueMonths() {
  const [rows] = await pool.query<Row[]>(
    `SELECT MONTH(ngay_dat) AS thang, SUM(tong_tien) AS doanh_thu, COUNT(*) AS so_don
       FROM don_hang
      WHERE trang_thai_don_hang <> 'Da huy'
        AND YEAR(ngay_dat) = (SELECT YEAR(MAX(ngay_dat)) FROM don_hang)
      GROUP BY MONTH(ngay_dat)`
  );
  const byMonth = new Map(rows.map((r) => [Number(r.thang), r]));
  const months = Array.from({ length: 12 }, (_, i) => {
    const r = byMonth.get(i + 1);
    return {
      label: `T${i + 1}`,
      revenue: r ? Math.round((Number(r.doanh_thu) / 1_000_000) * 100) / 100 : 0, // triệu đồng
      orders: r ? Number(r.so_don) : 0,
      isPeak: false,
      projected: false,
    };
  });
  const peak = months.reduce((best, m, i) => (m.revenue > months[best].revenue ? i : best), 0);
  if (months[peak].revenue > 0) months[peak].isPeak = true;
  return months;
}

const PERIOD_DAYS: Record<string, number> = { day: 1, week: 7, month: 30 };

/** Số liệu Dashboard tính bằng SQL. Kỳ tính lùi từ ngày có đơn gần nhất. */
async function getStats(period: string) {
  const days = PERIOD_DAYS[period] || 30;
  const [[anchorRow]] = await pool.query<Row[]>(
    "SELECT DATE(COALESCE(MAX(ngay_dat), NOW())) + INTERVAL 1 DAY AS anchor FROM don_hang"
  );
  const anchor = String(anchorRow.anchor).slice(0, 10);
  const sumIn = async (fromDays: number, toDays: number) => {
    const [[r]] = await pool.query<Row[]>(
      `SELECT COALESCE(SUM(tong_tien), 0) AS revenue, COUNT(*) AS orders
         FROM don_hang
        WHERE trang_thai_don_hang <> 'Da huy'
          AND ngay_dat >= ? - INTERVAL ? DAY AND ngay_dat < ? - INTERVAL ? DAY`,
      [anchor, fromDays, anchor, toDays]
    );
    return { revenue: Number(r.revenue), orders: Number(r.orders) };
  };
  const cur = await sumIn(days, 0);
  const prev = await sumIn(days * 2, days);
  const [statusRows] = await pool.query<Row[]>(
    "SELECT trang_thai_don_hang AS s, COUNT(*) AS n FROM don_hang GROUP BY trang_thai_don_hang"
  );
  const statusCounts: Record<string, number> = {};
  for (const s of Object.values(ORDER_STATUS_FROM_DB)) statusCounts[s] = 0;
  for (const r of statusRows) statusCounts[ORDER_STATUS_FROM_DB[r.s]] = Number(r.n);

  const [top] = await pool.query<Row[]>(
    `SELECT COALESCE(bt.ma_san_pham, sp.ma_san_pham) AS pid, MAX(ct.ten_san_pham) AS name,
            SUM(ct.so_luong) AS sold, SUM(ct.thanh_tien) AS revenue
       FROM chi_tiet_don_hang ct
       JOIN don_hang dh ON dh.ma_don_hang = ct.ma_don_hang AND dh.trang_thai_don_hang <> 'Da huy'
       LEFT JOIN bien_the_san_pham bt ON bt.ma_bien_the = ct.ma_bien_the
       LEFT JOIN san_pham sp ON sp.ma_sku = ct.ma_sku
      GROUP BY pid
      ORDER BY sold DESC, revenue DESC
      LIMIT 5`
  );
  const products = await getProducts();
  const byId = new Map(products.map((p) => [p.id, p]));
  const lowStock = products
    .filter((p) => p.active && p.stock < 0.2 * p.maxStock)
    .sort((a, b) => a.stock - b.stock)
    .map((p) => ({ id: p.id, name: p.name, sku: p.sku, image: p.image, stock: p.stock, maxStock: p.maxStock }));

  return {
    period: PERIOD_DAYS[period] ? period : "month",
    from: anchor,
    revenue: cur.revenue,
    orders: cur.orders,
    avgOrderValue: cur.orders ? Math.round(cur.revenue / cur.orders) : 0,
    prevRevenue: prev.revenue,
    prevOrders: prev.orders,
    statusCounts,
    topProducts: top
      .filter((t) => t.pid !== null)
      .map((t) => {
        const p = byId.get(toPid(Number(t.pid)));
        return { id: toPid(Number(t.pid)), name: p?.name || t.name, image: p?.image || "", sold: Number(t.sold), revenue: Number(t.revenue) };
      }),
    lowStock,
    revenueMonths: await getRevenueMonths(),
  };
}

function buildContent(products: ApiProduct[]) {
  const byId = new Map(products.map((p) => [p.id, p]));
  const collections = COLLECTIONS.map((c) => ({
    ...c,
    designCount: products.filter((p) => p.active && p.collectionTag === c.category).length,
  }));
  const lookSets = LOOK_SETS.map((l) => {
    const items = l.items
      .filter((it) => byId.has(it.productId))
      .map((it) => {
        const p = byId.get(it.productId)!;
        return { ...it, price: p.price, image: p.image };
      });
    const originalTotal = items.reduce((s, it) => s + it.price, 0);
    return { ...l, items, originalTotal, salePrice: Math.round(originalTotal * 0.9) };
  }).filter((l) => l.items.length > 0);
  return { heroSlides: HERO_SLIDES, collections, lookSets };
}

/* ======================= Router ======================= */

const wrap =
  (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) =>
    fn(req, res).catch(next);

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: "Quá nhiều lần đăng nhập từ địa chỉ này. Vui lòng thử lại sau.",
});

const forgotLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: "Quá nhiều yêu cầu đặt lại mật khẩu. Vui lòng thử lại sau.",
});

const resetLink = (token: string) => `${appUrl()}/dat-lai-mat-khau?token=${encodeURIComponent(token)}`;
const simulationEnabled = () => process.env.PAYMENT_SIMULATION !== "off";

/** Đối chiếu cookie quản trị với DB ở mỗi yêu cầu, để khóa / xóa / đổi vai trò có hiệu lực ngay. */
async function refreshAdminAuth(req: Request, res: Response, next: NextFunction) {
  const admin = req.auth.admin;
  if (!admin) return next();
  try {
    const [[row]] = await pool.query<Row[]>(
      "SELECT vai_tro, trang_thai_hoat_dong FROM tai_khoan_quan_tri WHERE ma_quan_tri = ?",
      [admin.id]
    );
    if (row && bool(row.trang_thai_hoat_dong)) {
      req.auth.admin = { id: admin.id, role: roleKeyOf(row.vai_tro) };
    } else {
      req.auth.admin = undefined;
      onlineAdmins.delete(admin.id);
      clearAuthCookie(res, ADMIN_COOKIE);
    }
    next();
  } catch (err) {
    next(err);
  }
}

export function createApiRouter() {
  const r = Router();
  r.use(readAuth, refreshAdminAuth);

  r.get(
    "/bootstrap",
    wrap(async (req, res) => {
      const isAdmin = !!req.auth.admin;
      const canSeeOrders = ["super_admin", "orders"].includes(req.auth.admin?.role || "");
      const [products, orders, admins, revenueMonths, coupons] = await Promise.all([
        getProducts(),
        canSeeOrders ? getOrders() : Promise.resolve([]),
        isAdmin ? getAdmins() : Promise.resolve([]),
        isAdmin ? getRevenueMonths() : Promise.resolve([]),
        getCoupons(),
      ]);
      res.json({ products, orders, admins, revenueMonths, coupons, ...buildContent(products) });
    })
  );

  /* ---------- Phiên đăng nhập ---------- */
  r.get(
    "/auth/me",
    wrap(async (req, res) => {
      const customer = req.auth.customerId ? await getCustomerProfile(req.auth.customerId) : null;
      const admin = req.auth.admin ? await getAdmin(req.auth.admin.id) : null;
      if (req.auth.customerId && !customer) clearAuthCookie(res, CUSTOMER_COOKIE);
      if (admin) onlineAdmins.add(admin.id);
      res.json({ customer, admin });
    })
  );

  /* ---------- Sản phẩm ---------- */
  r.get("/products", wrap(async (req, res) => res.json(queryProducts(await getProducts(), req.query))));

  r.get(
    "/products/:id/reviews",
    wrap(async (req, res) => {
      const [rows] = await pool.query<Row[]>(
        `SELECT * FROM danh_gia_san_pham WHERE ma_san_pham = ? ORDER BY ngay_tao DESC, ma_danh_gia DESC LIMIT 50`,
        [fromPid(req.params.id)]
      );
      res.json(
        rows.map((v) => ({
          id: Number(v.ma_danh_gia),
          author: v.ten_nguoi_danh_gia,
          rating: Number(v.so_sao),
          content: v.noi_dung || "",
          size: opt(v.kich_co_da_mua),
          color: opt(v.mau_sac_da_mua),
          verified: bool(v.da_mua_hang),
          date: ddmmyyyy(v.ngay_tao),
        }))
      );
    })
  );

  r.post(
    "/products/:id/reviews",
    requireCustomer,
    wrap(async (req, res) => {
      const pid = fromPid(req.params.id);
      const rating = Math.floor(Number(req.body?.rating));
      const content = String(req.body?.content || "").trim();
      if (!(rating >= 1 && rating <= 5)) throw new HttpError(400, "Vui lòng chọn từ 1 đến 5 sao.");
      if (content.length < 5) throw new HttpError(400, "Nội dung đánh giá cần tối thiểu 5 ký tự.");
      const [[p]] = await pool.query<Row[]>("SELECT ma_san_pham FROM san_pham WHERE ma_san_pham = ?", [pid]);
      if (!p) throw new HttpError(404, "Không tìm thấy sản phẩm.");
      const customerId = req.auth.customerId!;
      const [[kh]] = await pool.query<Row[]>("SELECT ho_ten FROM khach_hang WHERE ma_khach_hang = ?", [customerId]);
      const [bought] = await pool.query<Row[]>(
        `SELECT ct.kich_co, ct.mau_sac
           FROM chi_tiet_don_hang ct
           JOIN don_hang dh ON dh.ma_don_hang = ct.ma_don_hang
           JOIN bien_the_san_pham bt ON bt.ma_bien_the = ct.ma_bien_the
          WHERE dh.ma_khach_hang = ? AND dh.trang_thai_don_hang = 'Hoan thanh' AND bt.ma_san_pham = ?
          LIMIT 1`,
        [customerId, pid]
      );
      if (!bought.length) throw new HttpError(403, "Chỉ khách đã mua và nhận sản phẩm này mới được đánh giá.");
      await pool.query(
        `INSERT INTO danh_gia_san_pham (ma_san_pham, ma_khach_hang, ten_nguoi_danh_gia, so_sao, noi_dung, kich_co_da_mua, mau_sac_da_mua, da_mua_hang)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
        [pid, customerId, kh?.ho_ten || "Khách hàng", rating, content.slice(0, 2000), bought[0].kich_co || null, bought[0].mau_sac || null]
      );
      res.status(201).json({ ok: true, product: await getProduct(pid) });
    })
  );

  r.post(
    "/products",
    requireAdmin("inventory"),
    wrap(async (req, res) => {
      const b = req.body || {};
      if (!b.name || !b.sku || !(Number(b.price) > 0)) throw new HttpError(400, "Thiếu tên, SKU hoặc giá sản phẩm.");
      if (!b.image) throw new HttpError(400, "Vui lòng chọn ảnh chính cho sản phẩm.");
      const sizes: string[] = Array.isArray(b.sizes) && b.sizes.length ? b.sizes : ["Standard"];
      const colors: string[] = (Array.isArray(b.colors) ? b.colors : []).map((c: { name: string }) => c.name);
      if (colors.length === 0) colors.push("Mặc định");

      const id = await withTransaction(async (conn) => {
        const catId = await resolveCategoryId(conn, b.category, b.categoryLabel);
        const brandId = await resolveBrandId(conn, b.brand);
        let res: ResultSetHeader;
        try {
          [res] = await conn.query<ResultSetHeader>(
            `INSERT INTO san_pham (ma_sku, ten_san_pham, ma_danh_muc, ma_thuong_hieu, gia_ban, gia_goc, anh_chinh, bo_suu_tap_anh,
                                   da_ban, nhan_san_pham, san_pham_moi, ban_chay, dang_kinh_doanh, chat_lieu, chi_tiet_vai, mo_ta, bo_suu_tap)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              b.sku,
              b.name,
              catId,
              brandId,
              b.price,
              b.originalPrice ?? null,
              b.image,
              JSON.stringify(b.gallery?.length ? b.gallery : [b.image]),
              b.badge ?? null,
              b.isNew ? 1 : 0,
              b.isBestseller ? 1 : 0,
              b.active === false ? 0 : 1,
              b.material || null,
              String(b.material || "").slice(0, 100) || null,
              b.description || null,
              collectionText(b.collectionTag),
            ]
          );
        } catch (err: any) {
          if (err?.code === "ER_DUP_ENTRY") throw new HttpError(409, `Mã SKU "${b.sku}" đã tồn tại.`);
          throw err;
        }
        await syncVariants(conn, res.insertId, {
          sizes,
          colors,
          stock: Number(b.stock) || 0,
          variants: Array.isArray(b.variants) ? b.variants : undefined,
        });
        return res.insertId;
      });
      res.status(201).json(await getProduct(id));
    })
  );

  r.get(
    "/products/check-sku",
    requireAdmin("inventory"),
    wrap(async (req, res) => {
      const sku = String(req.query.sku || "").trim();
      const exclude = req.query.exclude ? fromPid(String(req.query.exclude)) : 0;
      const [rows] = await pool.query<Row[]>("SELECT ma_san_pham FROM san_pham WHERE ma_sku = ? AND ma_san_pham <> ?", [sku, exclude]);
      res.json({ available: !!sku && rows.length === 0 });
    })
  );

  r.patch(
    "/products/:id",
    requireAdmin("inventory"),
    wrap(async (req, res) => {
      const id = fromPid(req.params.id);
      const b = req.body || {};
      await withTransaction(async (conn) => {
        const [exists] = await conn.query<Row[]>("SELECT ma_san_pham FROM san_pham WHERE ma_san_pham = ?", [id]);
        if (!exists[0]) throw new HttpError(404, "Không tìm thấy sản phẩm.");

        const sets: string[] = [];
        const vals: unknown[] = [];
        const set = (col: string, v: unknown) => {
          sets.push(`${col} = ?`);
          vals.push(v);
        };
        if ("name" in b) set("ten_san_pham", b.name);
        if ("sku" in b) set("ma_sku", b.sku);
        if ("price" in b) set("gia_ban", b.price);
        if ("originalPrice" in b) set("gia_goc", b.originalPrice ?? null);
        if ("badge" in b) set("nhan_san_pham", b.badge ?? null);
        if ("isNew" in b) set("san_pham_moi", b.isNew ? 1 : 0);
        if ("isBestseller" in b) set("ban_chay", b.isBestseller ? 1 : 0);
        if ("active" in b) set("dang_kinh_doanh", b.active ? 1 : 0);
        if ("material" in b) set("chat_lieu", b.material);
        if ("description" in b) set("mo_ta", b.description);
        if ("image" in b) set("anh_chinh", b.image);
        if ("gallery" in b) set("bo_suu_tap_anh", JSON.stringify(b.gallery || []));
        if ("collectionTag" in b) set("bo_suu_tap", collectionText(b.collectionTag));
        if ("category" in b || "categoryLabel" in b) set("ma_danh_muc", await resolveCategoryId(conn, b.category, b.categoryLabel));
        if ("brand" in b) set("ma_thuong_hieu", await resolveBrandId(conn, b.brand));
        if (sets.length) {
          try {
            await conn.query(`UPDATE san_pham SET ${sets.join(", ")} WHERE ma_san_pham = ?`, [...vals, id]);
          } catch (err: any) {
            if (err?.code === "ER_DUP_ENTRY") throw new HttpError(409, `Mã SKU "${b.sku}" đã tồn tại.`);
            throw err;
          }
        }
        if ("sizes" in b || "colors" in b || "stock" in b || "variants" in b) {
          await syncVariants(conn, id, {
            sizes: Array.isArray(b.sizes) ? b.sizes : undefined,
            colors: Array.isArray(b.colors) ? b.colors.map((c: { name: string }) => c.name) : undefined,
            stock: "stock" in b ? Number(b.stock) : undefined,
            variants: Array.isArray(b.variants) ? b.variants : undefined,
          });
        }
      });
      res.json(await getProduct(id));
    })
  );

  /** Sản phẩm đã có trong đơn hàng chỉ bị ẩn (xóa mềm); còn lại xóa hẳn. */
  r.post(
    "/products/delete",
    requireAdmin("inventory"),
    wrap(async (req, res) => {
      const ids: number[] = (Array.isArray(req.body?.ids) ? req.body.ids : []).map(fromPid).filter(Boolean);
      if (ids.length === 0) return res.json({ deleted: 0, hidden: 0, hiddenIds: [] });
      const result = await withTransaction(async (conn) => {
        const [used] = await conn.query<Row[]>(
          `SELECT DISTINCT sp.ma_san_pham
             FROM san_pham sp
             JOIN bien_the_san_pham bt ON bt.ma_san_pham = sp.ma_san_pham
             JOIN chi_tiet_don_hang ct ON ct.ma_bien_the = bt.ma_bien_the
            WHERE sp.ma_san_pham IN (?)
           UNION
           SELECT sp.ma_san_pham FROM san_pham sp JOIN chi_tiet_don_hang ct ON ct.ma_sku = sp.ma_sku
            WHERE sp.ma_san_pham IN (?)`,
          [ids, ids]
        );
        const hidden = used.map((u) => Number(u.ma_san_pham));
        const removable = ids.filter((id) => !hidden.includes(id));
        if (hidden.length) await conn.query("UPDATE san_pham SET dang_kinh_doanh = 0 WHERE ma_san_pham IN (?)", [hidden]);
        let deleted = 0;
        if (removable.length) {
          const [d] = await conn.query<ResultSetHeader>("DELETE FROM san_pham WHERE ma_san_pham IN (?)", [removable]);
          deleted = d.affectedRows;
        }
        return { deleted, hidden: hidden.length, hiddenIds: hidden.map(toPid), deletedIds: removable.map(toPid) };
      });
      res.json(result);
    })
  );

  /* ---------- Upload ảnh ---------- */
  r.post(
    "/uploads",
    requireAdmin(),
    wrap(async (req, res) => {
      const dataUrl = String(req.body?.dataUrl || "");
      const m = dataUrl.match(/^data:image\/(png|jpe?g|webp|gif);base64,(.+)$/);
      if (!m) throw new HttpError(400, "Chỉ chấp nhận ảnh PNG, JPG, WEBP hoặc GIF.");
      const buf = Buffer.from(m[2], "base64");
      if (buf.length > 5 * 1024 * 1024) throw new HttpError(413, "Ảnh vượt quá 5MB.");
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
      const name = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${m[1] === "jpeg" ? "jpg" : m[1]}`;
      fs.writeFileSync(path.join(UPLOAD_DIR, name), buf);
      res.status(201).json({ url: `/uploads/${name}` });
    })
  );

  /* ---------- Đơn hàng ---------- */
  r.get(
    "/orders",
    requireAdmin("orders"),
    wrap(async (req, res) => {
      const where: string[] = [];
      const params: unknown[] = [];
      const status = ORDER_STATUS_TO_DB[String(req.query.status || "")];
      if (status) (where.push("dh.trang_thai_don_hang = ?"), params.push(status));
      if (req.query.from) (where.push("dh.ngay_dat >= ?"), params.push(String(req.query.from)));
      if (req.query.to) (where.push("dh.ngay_dat < ? + INTERVAL 1 DAY"), params.push(String(req.query.to)));
      const payment = PAYMENT_TO_DB[String(req.query.payment || "")];
      if (payment) {
        where.push(
          "(SELECT tt.phuong_thuc_thanh_toan FROM thanh_toan tt WHERE tt.ma_don_hang = dh.ma_don_hang ORDER BY tt.ma_thanh_toan DESC LIMIT 1) = ?"
        );
        params.push(payment);
      }
      res.json(await getOrders(pool, where.length ? `WHERE ${where.join(" AND ")}` : "", params));
    })
  );

  r.get("/coupons", wrap(async (_req, res) => res.json(await getCoupons())));

  r.post(
    "/orders",
    requireCustomer,
    wrap(async (req, res) => {
      const b = req.body || {};
      const items: Array<{ productId: string; size: string; colorName: string; quantity: number; lookSetId?: string }> =
        Array.isArray(b.items) ? b.items : [];
      const name = String(b.customerName || "").trim();
      const phone = String(b.customerPhone || "").replace(/[\s.-]/g, "");
      const email = String(b.customerEmail || "").trim();
      if (!name || !phone || !String(b.shippingAddress || "").trim() || items.length === 0) {
        throw new HttpError(400, "Thiếu thông tin giao hàng hoặc giỏ hàng trống.");
      }
      if (!PHONE_RE.test(phone)) throw new HttpError(400, "Số điện thoại không hợp lệ.");
      if (email && !EMAIL_RE.test(email)) throw new HttpError(400, "Email không hợp lệ.");
      if (!PAYMENT_TO_DB[b.paymentMethod]) throw new HttpError(400, "Phương thức thanh toán không hợp lệ.");

      const orderId = await withTransaction(async (conn) => {
        const customerId = req.auth.customerId!;

        // Giá và tồn kho lấy từ DB, không dùng số liệu trình duyệt gửi lên
        const lines: Array<{ variantId: number; productId: number; name: string; sku: string; size: string; color: string; price: number; qty: number }> = [];
        for (const it of items) {
          const pidNum = fromPid(it.productId);
          const qty = Math.floor(Number(it.quantity));
          if (!(qty >= 1 && qty <= 99)) throw new HttpError(400, "Số lượng sản phẩm không hợp lệ.");
          const [vs] = await conn.query<Row[]>(
            `SELECT bt.*, sp.ten_san_pham, sp.ma_sku, sp.gia_ban, sp.dang_kinh_doanh
               FROM bien_the_san_pham bt JOIN san_pham sp ON sp.ma_san_pham = bt.ma_san_pham
              WHERE bt.ma_san_pham = ? AND bt.kich_co = ? AND bt.mau_sac = ?
              FOR UPDATE`,
            [pidNum, it.size, it.colorName]
          );
          const v = vs[0];
          if (!v || !bool(v.dang_kinh_doanh)) {
            throw new HttpError(409, `Sản phẩm ${it.productId} (${it.size} / ${it.colorName}) không còn kinh doanh.`);
          }
          const already = lines.filter((l) => l.variantId === v.ma_bien_the).reduce((s, l) => s + l.qty, 0);
          if (Number(v.so_luong_ton) < qty + already) {
            throw new HttpError(409, `"${v.ten_san_pham}" (${v.kich_co} / ${v.mau_sac}) chỉ còn ${v.so_luong_ton} sản phẩm.`);
          }
          let price = Number(v.gia_ban);
          if (it.lookSetId) {
            const look = LOOK_SETS.find((l) => l.id === it.lookSetId);
            if (!look?.items.some((x) => x.productId === toPid(pidNum))) {
              throw new HttpError(400, "Sản phẩm không thuộc bộ phối đồ đã chọn.");
            }
            price = Math.round(price * 0.9);
          }
          lines.push({ variantId: v.ma_bien_the, productId: pidNum, name: v.ten_san_pham, sku: v.ma_sku, size: v.kich_co, color: v.mau_sac, price, qty });
        }

        const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
        let discount = 0;
        let couponId: number | null = null;
        if (b.coupon) {
          const [cs] = await conn.query<Row[]>(
            `SELECT * FROM ma_giam_gia WHERE ma_code = ? AND ${VALID_COUPON_SQL} FOR UPDATE`,
            [String(b.coupon).toUpperCase()]
          );
          const c = cs[0];
          if (!c) throw new HttpError(400, `Mã giảm giá ${b.coupon} không còn hiệu lực.`);
          if (subtotal < Number(c.don_toi_thieu)) {
            throw new HttpError(400, `Mã ${c.ma_code} áp dụng cho đơn từ ${Number(c.don_toi_thieu).toLocaleString("vi-VN")}đ.`);
          }
          const cv = couponValue(c);
          discount = cv.type === "amount" ? Math.min(cv.amount, subtotal) : Math.round((subtotal * cv.percent) / 100);
          if (cv.type === "percent" && c.giam_toi_da !== null) discount = Math.min(discount, Number(c.giam_toi_da));
          couponId = Number(c.ma_khuyen_mai);
          await conn.query("UPDATE ma_giam_gia SET da_su_dung = da_su_dung + 1 WHERE ma_khuyen_mai = ?", [couponId]);
        }
        const shippingFee = subtotal >= 1_000_000 ? 0 : 45_000;
        const total = Math.max(0, subtotal - discount + shippingFee);

        const no = await nextNumber(conn, "don_hang", "ma_don_hang", "#ORD-", 8900);
        const id = `#ORD-${no}`;
        const address = [String(b.shippingAddress).trim(), b.city].filter(Boolean).join(", ");
        await conn.query(
          `INSERT INTO don_hang (ma_don_hang, ma_khach_hang, ma_khuyen_mai, ten_nguoi_nhan, so_dien_thoai, dia_chi_giao_hang, ghi_chu,
                                 tam_tinh, so_tien_giam, phi_van_chuyen, tong_tien, trang_thai_don_hang)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Cho xac nhan')`,
          [id, customerId, couponId, name, phone, address, b.note || null, subtotal, discount, shippingFee, total]
        );
        for (const l of lines) {
          await conn.query(
            `INSERT INTO chi_tiet_don_hang (ma_don_hang, ma_bien_the, ten_san_pham, ma_sku, kich_co, mau_sac, don_gia, so_luong, thanh_tien)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, l.variantId, l.name, l.sku, l.size, l.color, l.price, l.qty, l.price * l.qty]
          );
          await conn.query(
            // MySQL gán từ trái sang phải: dang_con_hang dùng so_luong_ton đã trừ
            "UPDATE bien_the_san_pham SET so_luong_ton = so_luong_ton - ?, dang_con_hang = (so_luong_ton > 0) WHERE ma_bien_the = ?",
            [l.qty, l.variantId]
          );
        }
        await conn.query(
          `INSERT INTO thanh_toan (ma_don_hang, phuong_thuc_thanh_toan, so_tien, trang_thai, noi_dung_giao_dich)
           VALUES (?, ?, ?, 'Cho thanh toan', ?)`,
          [id, PAYMENT_TO_DB[b.paymentMethod], total, `Thanh toan don hang ${id}`]
        );
        await conn.query(
          "DELETE ct FROM chi_tiet_gio_hang ct JOIN gio_hang gh ON gh.ma_gio_hang = ct.ma_gio_hang WHERE gh.ma_khach_hang = ?",
          [customerId]
        );
        return id;
      });

      const online = b.paymentMethod === "card" || b.paymentMethod === "ewallet";
      res.status(201).json({
        order: await getOrder(orderId),
        products: await getProducts(),
        payToken: online && simulationEnabled() ? signPayToken(orderId) : undefined,
      });
    })
  );

  /** Cổng thanh toán mô phỏng cho thẻ / ví điện tử: không nhận thông tin thẻ, không có tiền thật. */
  r.post(
    "/payments/simulate",
    wrap(async (req, res) => {
      if (!simulationEnabled()) throw new HttpError(403, "Thanh toán mô phỏng đang tắt.");
      const orderId = readPayToken(String(req.body?.token || ""));
      if (!orderId) throw new HttpError(400, "Phiên thanh toán không hợp lệ hoặc đã hết hạn.");
      if (req.body?.success !== true) {
        return res.json({ paid: false, order: await getOrder(orderId) });
      }
      const [result] = await pool.query<ResultSetHeader>(
        `UPDATE thanh_toan tt JOIN don_hang dh ON dh.ma_don_hang = tt.ma_don_hang
            SET tt.trang_thai = 'Thanh cong', tt.thoi_gian_thanh_toan = NOW(), tt.ma_giao_dich = ?,
                tt.noi_dung_giao_dich = CONCAT('[MO PHONG] Thanh toan don hang ', tt.ma_don_hang)
          WHERE tt.ma_don_hang = ? AND tt.trang_thai = 'Cho thanh toan' AND dh.trang_thai_don_hang <> 'Da huy'
            AND tt.phuong_thuc_thanh_toan IN ('The Quoc Te', 'Vi dien tu')`,
        [`SIM-${crypto.randomUUID()}`, orderId]
      );
      if (result.affectedRows === 0) throw new HttpError(409, "Đơn hàng không có khoản thanh toán đang chờ.");
      res.json({ paid: true, order: await getOrder(orderId) });
    })
  );

  r.patch(
    "/orders/:id/status",
    requireAdmin("orders"),
    wrap(async (req, res) => {
      const dbStatus = ORDER_STATUS_TO_DB[req.body?.status];
      if (!dbStatus) throw new HttpError(400, "Trạng thái đơn hàng không hợp lệ.");
      await withTransaction(async (conn) => {
        await changeOrderStatus(conn, req.params.id, dbStatus);
        await conn.query("UPDATE don_hang SET ma_quan_tri_xu_ly = ? WHERE ma_don_hang = ?", [req.auth.admin!.id, req.params.id]);
      });
      res.json(await getOrder(req.params.id));
    })
  );

  r.patch(
    "/orders/:id/payment",
    requireAdmin("orders"),
    wrap(async (req, res) => {
      const [result] = await pool.query<ResultSetHeader>(
        `UPDATE thanh_toan SET trang_thai = 'Thanh cong', thoi_gian_thanh_toan = COALESCE(thoi_gian_thanh_toan, NOW())
          WHERE ma_don_hang = ? AND trang_thai = 'Cho thanh toan'`,
        [req.params.id]
      );
      if (result.affectedRows === 0) throw new HttpError(409, "Đơn hàng không có khoản thanh toán đang chờ.");
      res.json(await getOrder(req.params.id));
    })
  );

  /* ---------- Mã giảm giá (quản trị) ---------- */
  r.get(
    "/admin/coupons",
    requireAdmin("orders"),
    wrap(async (_req, res) => {
      const [rows] = await pool.query<Row[]>("SELECT * FROM ma_giam_gia ORDER BY ma_khuyen_mai DESC");
      res.json(rows.map(mapCouponAdmin));
    })
  );

  const couponFields = (b: any, partial: boolean) => {
    const out: Record<string, unknown> = {};
    if (!partial || "code" in b) {
      const code = String(b.code || "").trim().toUpperCase();
      if (!/^[A-Z0-9_-]{3,30}$/.test(code)) throw new HttpError(400, "Mã giảm giá gồm 3-30 ký tự chữ, số, - hoặc _.");
      out.ma_code = code;
    }
    if (b.type === "amount") {
      const a = Math.floor(Number(b.amount));
      if (!(a >= 1000 && a <= 100_000_000)) throw new HttpError(400, "Số tiền giảm phải từ 1.000đ đến 100.000.000đ.");
      out.loai_giam = "so_tien";
      out.gia_tri_giam = a;
    } else if (!partial || "percent" in b) {
      const p = Math.floor(Number(b.percent));
      if (!(p >= 1 && p <= 100)) throw new HttpError(400, "Phần trăm giảm phải từ 1 đến 100.");
      out.loai_giam = "phan_tram";
      out.gia_tri_giam = p;
    }
    if ("description" in b) out.mo_ta = String(b.description || "").slice(0, 255) || null;
    if ("minOrder" in b) out.don_toi_thieu = Math.max(0, Math.floor(Number(b.minOrder) || 0));
    if ("maxDiscount" in b) out.giam_toi_da = b.maxDiscount === null || b.maxDiscount === "" ? null : Math.max(0, Math.floor(Number(b.maxDiscount)));
    if ("usageLimit" in b) out.gioi_han_luot_dung = b.usageLimit === null || b.usageLimit === "" ? null : Math.max(0, Math.floor(Number(b.usageLimit)));
    if ("startsAt" in b) out.ngay_bat_dau = b.startsAt || null;
    if ("endsAt" in b) out.ngay_ket_thuc = b.endsAt ? `${String(b.endsAt).slice(0, 10)} 23:59:59` : null;
    if ("active" in b) out.dang_hoat_dong = b.active ? 1 : 0;
    return out;
  };

  r.post(
    "/admin/coupons",
    requireAdmin("orders"),
    wrap(async (req, res) => {
      const f = couponFields(req.body || {}, false);
      try {
        const [result] = await pool.query<ResultSetHeader>(
          `INSERT INTO ma_giam_gia (${Object.keys(f).join(", ")}) VALUES (${Object.keys(f).map(() => "?").join(", ")})`,
          Object.values(f)
        );
        const [[row]] = await pool.query<Row[]>("SELECT * FROM ma_giam_gia WHERE ma_khuyen_mai = ?", [result.insertId]);
        res.status(201).json(mapCouponAdmin(row));
      } catch (err: any) {
        if (err?.code === "ER_DUP_ENTRY") throw new HttpError(409, `Mã ${f.ma_code} đã tồn tại.`);
        throw err;
      }
    })
  );

  r.patch(
    "/admin/coupons/:id",
    requireAdmin("orders"),
    wrap(async (req, res) => {
      const f = couponFields(req.body || {}, true);
      if (Object.keys(f).length) {
        try {
          await pool.query(
            `UPDATE ma_giam_gia SET ${Object.keys(f).map((k) => `${k} = ?`).join(", ")} WHERE ma_khuyen_mai = ?`,
            [...Object.values(f), Number(req.params.id)]
          );
        } catch (err: any) {
          if (err?.code === "ER_DUP_ENTRY") throw new HttpError(409, `Mã ${f.ma_code} đã tồn tại.`);
          throw err;
        }
      }
      const [[row]] = await pool.query<Row[]>("SELECT * FROM ma_giam_gia WHERE ma_khuyen_mai = ?", [Number(req.params.id)]);
      if (!row) throw new HttpError(404, "Không tìm thấy mã giảm giá.");
      res.json(mapCouponAdmin(row));
    })
  );

  r.delete(
    "/admin/coupons/:id",
    requireAdmin("orders"),
    wrap(async (req, res) => {
      // Mã đã dùng trong đơn thì chỉ tắt, chưa dùng thì xóa hẳn
      const id = Number(req.params.id);
      const [used] = await pool.query<Row[]>("SELECT 1 FROM don_hang WHERE ma_khuyen_mai = ? LIMIT 1", [id]);
      if (used.length) await pool.query("UPDATE ma_giam_gia SET dang_hoat_dong = 0 WHERE ma_khuyen_mai = ?", [id]);
      else await pool.query("DELETE FROM ma_giam_gia WHERE ma_khuyen_mai = ?", [id]);
      res.json({ ok: true, softDeleted: used.length > 0 });
    })
  );

  /* ---------- Thống kê ---------- */
  r.get("/admin/stats", requireAdmin(), wrap(async (req, res) => res.json(await getStats(String(req.query.period || "month")))));

  /* ---------- Khách hàng ---------- */
  r.post(
    "/customers/login",
    loginLimiter,
    wrap(async (req, res) => {
      const { email, password } = req.body || {};
      if (!email || !password) throw new HttpError(400, "Vui lòng nhập email và mật khẩu.");
      const [rows] = await pool.query<Row[]>(
        "SELECT ma_khach_hang, mat_khau FROM khach_hang WHERE email = ? AND trang_thai_hoat_dong = 1",
        [String(email).trim()]
      );
      const check = await verifyPassword(rows[0]?.mat_khau ?? null, String(password));
      if (!rows[0] || !check.ok) throw new HttpError(401, "Email hoặc mật khẩu không đúng.");
      if (check.needsUpgrade) {
        await pool.query("UPDATE khach_hang SET mat_khau = ? WHERE ma_khach_hang = ?", [await hashPassword(password), rows[0].ma_khach_hang]);
      }
      setAuthCookie(res, CUSTOMER_COOKIE, { sub: rows[0].ma_khach_hang, kind: "customer" });
      res.json(await getCustomerProfile(rows[0].ma_khach_hang));
    })
  );

  r.post(
    "/customers/register",
    loginLimiter,
    wrap(async (req, res) => {
      const name = String(req.body?.name || "").trim();
      const email = String(req.body?.email || "").trim();
      const phone = String(req.body?.phone || "").replace(/[\s.-]/g, "");
      const password = String(req.body?.password || "");
      if (!name || !email || !password) throw new HttpError(400, "Vui lòng nhập họ tên, email và mật khẩu.");
      if (!EMAIL_RE.test(email)) throw new HttpError(400, "Email không hợp lệ.");
      if (phone && !PHONE_RE.test(phone)) throw new HttpError(400, "Số điện thoại không hợp lệ.");
      if (password.length < 6) throw new HttpError(400, "Mật khẩu cần tối thiểu 6 ký tự.");
      const [dup] = await pool.query<Row[]>(
        "SELECT email, so_dien_thoai FROM khach_hang WHERE email = ? OR (so_dien_thoai IS NOT NULL AND so_dien_thoai = ?)",
        [email, phone || null]
      );
      if (dup.some((d) => d.email === email)) throw new HttpError(409, "Email này đã được đăng ký.");
      if (dup.length) throw new HttpError(409, "Số điện thoại này đã được đăng ký.");
      const no = await nextNumber(pool, "khach_hang", "ma_khach_hang", "KH", 1);
      const id = `KH${String(no).padStart(3, "0")}`;
      await pool.query(
        `INSERT INTO khach_hang (ma_khach_hang, ho_ten, email, so_dien_thoai, mat_khau, phuong_thuc_dang_nhap)
         VALUES (?, ?, ?, ?, ?, 'Tai khoan')`,
        [id, name, email, phone || null, await hashPassword(password)]
      );
      setAuthCookie(res, CUSTOMER_COOKIE, { sub: id, kind: "customer" });
      res.status(201).json(await getCustomerProfile(id));
    })
  );

  /* ---------- Quên / đặt lại mật khẩu ---------- */
  r.post(
    "/password/forgot",
    forgotLimiter,
    wrap(async (req, res) => {
      const email = String(req.body?.email || "").trim();
      if (!EMAIL_RE.test(email)) throw new HttpError(400, "Email không hợp lệ.");
      const [[kh]] = await pool.query<Row[]>(
        "SELECT ma_khach_hang, ho_ten, email, mat_khau FROM khach_hang WHERE email = ? AND trang_thai_hoat_dong = 1",
        [email]
      );
      if (kh) {
        const link = resetLink(signResetToken("reset-customer", kh.ma_khach_hang, kh.mat_khau, "30m"));
        // Không chờ gửi xong để thời gian phản hồi không cho biết email có tồn tại hay không
        void sendMail(
          kh.email,
          "Đặt lại mật khẩu K&M Fashion",
          `Xin chào ${kh.ho_ten},\n\nMở liên kết sau để đặt lại mật khẩu (hiệu lực 30 phút, dùng một lần):\n${link}\n\nNếu bạn không yêu cầu, hãy bỏ qua email này.`
        );
      }
      res.json({ ok: true, mailConfigured: mailConfigured() });
    })
  );

  r.post(
    "/password/reset",
    loginLimiter,
    wrap(async (req, res) => {
      const token = String(req.body?.token || "");
      const password = String(req.body?.password || "");
      const info = peekResetToken(token);
      const expired = new HttpError(400, "Liên kết không hợp lệ, đã dùng hoặc đã hết hạn.");
      if (!info) throw expired;
      const isAdmin = info.kind === "reset-admin";
      const [table, idCol] = isAdmin ? ["tai_khoan_quan_tri", "ma_quan_tri"] : ["khach_hang", "ma_khach_hang"];
      const [[row]] = await pool.query<Row[]>(`SELECT email, mat_khau FROM ${table} WHERE ${idCol} = ?`, [info.sub]);
      if (!row || !isResetTokenValid(token, row.mat_khau)) throw expired;
      const min = isAdmin ? 8 : 6;
      if (password.length < min) throw new HttpError(400, `Mật khẩu cần tối thiểu ${min} ký tự.`);
      const [upd] = await pool.query<ResultSetHeader>(`UPDATE ${table} SET mat_khau = ? WHERE ${idCol} = ? AND mat_khau <=> ?`, [
        await hashPassword(password),
        info.sub,
        row.mat_khau,
      ]);
      if (upd.affectedRows === 0) throw expired;
      if (isAdmin) clearLoginFailures(row.email);
      res.json({ ok: true, kind: isAdmin ? "admin" : "customer" });
    })
  );

  /* ---------- Giỏ hàng thành viên ---------- */
  r.get("/customers/me/cart", requireCustomer, wrap(async (req, res) => res.json(await getCart(req.auth.customerId!))));
  r.put(
    "/customers/me/cart",
    requireCustomer,
    wrap(async (req, res) => res.json(await saveCart(req.auth.customerId!, req.body?.items, "replace")))
  );
  r.post(
    "/customers/me/cart/merge",
    requireCustomer,
    wrap(async (req, res) => res.json(await saveCart(req.auth.customerId!, req.body?.items, "merge")))
  );

  r.post("/customers/logout", (_req, res) => {
    clearAuthCookie(res, CUSTOMER_COOKIE);
    res.json({ ok: true });
  });

  r.get(
    "/customers/me/orders",
    requireCustomer,
    wrap(async (req, res) => res.json(await getOrders(pool, "WHERE dh.ma_khach_hang = ?", [req.auth.customerId])))
  );

  r.post(
    "/customers/me/orders/:id/cancel",
    requireCustomer,
    wrap(async (req, res) => {
      await withTransaction(async (conn) => {
        const [rows] = await conn.query<Row[]>(
          "SELECT trang_thai_don_hang FROM don_hang WHERE ma_don_hang = ? AND ma_khach_hang = ? FOR UPDATE",
          [req.params.id, req.auth.customerId]
        );
        if (!rows[0]) throw new HttpError(404, "Không tìm thấy đơn hàng của quý khách.");
        if (rows[0].trang_thai_don_hang !== "Cho xac nhan") {
          throw new HttpError(409, "Chỉ hủy được đơn đang ở trạng thái Chờ xác nhận.");
        }
        await changeOrderStatus(conn, req.params.id, "Da huy");
      });
      res.json({ order: await getOrder(req.params.id), products: await getProducts() });
    })
  );

  r.put(
    "/customers/me/measurements",
    requireCustomer,
    wrap(async (req, res) => {
      const num = (k: string, lo: number, hi: number) => {
        const raw = req.body?.[k];
        if (raw === undefined || raw === null || String(raw).trim() === "") return null;
        const n = parseInt(String(raw), 10);
        if (!(n >= lo && n <= hi)) throw new HttpError(400, `Số đo "${k}" không hợp lệ.`);
        return n;
      };
      const vals = [num("height", 100, 230), num("weight", 25, 200), num("bust", 50, 160), num("waist", 40, 160), num("hip", 50, 180)];
      await pool.query(
        `INSERT INTO ho_so_phong_cach (ma_khach_hang, chieu_cao, can_nang, vong_nguc, vong_eo, vong_mong)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE chieu_cao = VALUES(chieu_cao), can_nang = VALUES(can_nang),
           vong_nguc = VALUES(vong_nguc), vong_eo = VALUES(vong_eo), vong_mong = VALUES(vong_mong)`,
        [req.auth.customerId, ...vals]
      );
      res.json(await getCustomerProfile(req.auth.customerId!));
    })
  );

  r.post(
    "/customers/me/favorites",
    requireCustomer,
    wrap(async (req, res) => {
      await pool.query("INSERT IGNORE INTO yeu_thich (ma_khach_hang, ma_san_pham) VALUES (?, ?)", [
        req.auth.customerId,
        fromPid(req.body?.productId),
      ]);
      res.json({ ok: true });
    })
  );

  r.delete(
    "/customers/me/favorites/:productId",
    requireCustomer,
    wrap(async (req, res) => {
      await pool.query("DELETE FROM yeu_thich WHERE ma_khach_hang = ? AND ma_san_pham = ?", [
        req.auth.customerId,
        fromPid(req.params.productId),
      ]);
      res.json({ ok: true });
    })
  );

  /* ---------- Quản trị ---------- */
  r.get("/admins", requireAdmin(), wrap(async (_req, res) => res.json(await getAdmins())));

  r.post(
    "/admins/login",
    loginLimiter,
    wrap(async (req, res) => {
      const email = String(req.body?.email || "").trim();
      const password = String(req.body?.password || "");
      if (!email || !password) throw new HttpError(400, "Vui lòng nhập email và mật khẩu quản trị.");
      assertNotLocked(email);
      const [rows] = await pool.query<Row[]>("SELECT * FROM tai_khoan_quan_tri WHERE email = ?", [email]);
      const r0 = rows[0];
      const check = await verifyPassword(r0?.mat_khau ?? null, password);
      if (!r0 || !check.ok) {
        const left = recordLoginFailure(email);
        throw new HttpError(
          401,
          left > 0
            ? `Email hoặc mật khẩu quản trị không đúng. Còn ${left} lần thử.`
            : "Sai mật khẩu 5 lần. Tài khoản tạm khóa 15 phút."
        );
      }
      if (!bool(r0.trang_thai_hoat_dong)) throw new HttpError(403, "Tài khoản quản trị đã bị vô hiệu hóa.");
      clearLoginFailures(email);
      await pool.query(
        `UPDATE tai_khoan_quan_tri SET lan_dang_nhap_cuoi = NOW(), ip_dang_nhap_cuoi = ?${check.needsUpgrade ? ", mat_khau = ?" : ""}
          WHERE ma_quan_tri = ?`,
        check.needsUpgrade ? [req.ip || null, await hashPassword(password), r0.ma_quan_tri] : [req.ip || null, r0.ma_quan_tri]
      );
      onlineAdmins.add(r0.ma_quan_tri);
      const admin = (await getAdmin(r0.ma_quan_tri))!;
      setAuthCookie(res, ADMIN_COOKIE, { sub: admin.id, kind: "admin", role: admin.roleKey });
      res.json(admin);
    })
  );

  r.post("/admins/logout", (req, res) => {
    if (req.auth.admin) onlineAdmins.delete(req.auth.admin.id);
    clearAuthCookie(res, ADMIN_COOKIE);
    res.json({ ok: true });
  });

  r.post(
    "/admins/me/password",
    requireAdmin(),
    wrap(async (req, res) => {
      const oldPassword = String(req.body?.oldPassword || "");
      const newPassword = String(req.body?.newPassword || "");
      if (newPassword.length < 8) throw new HttpError(400, "Mật khẩu mới cần tối thiểu 8 ký tự.");
      const [[row]] = await pool.query<Row[]>("SELECT mat_khau FROM tai_khoan_quan_tri WHERE ma_quan_tri = ?", [req.auth.admin!.id]);
      if (!row || !(await verifyPassword(row.mat_khau, oldPassword)).ok) throw new HttpError(400, "Mật khẩu hiện tại không đúng.");
      await pool.query("UPDATE tai_khoan_quan_tri SET mat_khau = ? WHERE ma_quan_tri = ?", [await hashPassword(newPassword), req.auth.admin!.id]);
      res.json({ ok: true });
    })
  );

  r.post(
    "/admins",
    requireAdmin("super_admin"),
    wrap(async (req, res) => {
      const b = req.body || {};
      const name = String(b.name || "").trim();
      const email = String(b.email || "").trim();
      if (!name || !email) throw new HttpError(400, "Thiếu tên hoặc email.");
      if (!EMAIL_RE.test(email)) throw new HttpError(400, "Email không hợp lệ.");
      const key: RoleKey = b.roleKey && b.roleKey in ROLE_INFO ? b.roleKey : roleKeyOf(`${b.roleTitle || ""} ${b.roleBadge || ""}`);
      if (key === "super_admin") throw new HttpError(400, "Không thể mời thêm Super Admin.");
      const no = await nextNumber(pool, "tai_khoan_quan_tri", "ma_quan_tri", "adm-", 1);
      const id = `adm-${no}`;
      // Mật khẩu ngẫu nhiên không ai biết; người được mời tự đặt mật khẩu qua liên kết
      const initial = await hashPassword(crypto.randomBytes(24).toString("base64url"));
      const branch = String(b.branch || "").trim().slice(0, 100) || null;
      try {
        await pool.query(
          `INSERT INTO tai_khoan_quan_tri (ma_quan_tri, ho_ten, email, mat_khau, vai_tro, anh_dai_dien, chi_nhanh, trang_thai_hoat_dong)
           VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
          [id, name, email, initial, ROLE_INFO[key].db, b.avatar || null, branch]
        );
      } catch (err: any) {
        if (err?.code === "ER_DUP_ENTRY") throw new HttpError(409, "Email quản trị đã tồn tại.");
        throw err;
      }
      const link = resetLink(signResetToken("reset-admin", id, initial, "3d"));
      const emailSent = await sendMail(
        email,
        "Lời mời quản trị K&M Fashion",
        `Xin chào ${name},\n\nBạn được mời làm ${ROLE_INFO[key].badge} tại K&M Admin Portal.\nMở liên kết sau để đặt mật khẩu (hiệu lực 3 ngày, dùng một lần):\n${link}`
      );
      // Không gửi được email thì trả liên kết cho Super Admin tự chuyển cho người được mời
      res.status(201).json({ admin: await getAdmin(id), emailSent, inviteUrl: emailSent ? undefined : link });
    })
  );

  r.patch(
    "/admins/:id",
    requireAdmin(),
    wrap(async (req, res) => {
      const self = req.auth.admin!;
      const isSuper = self.role === "super_admin";
      if (!isSuper && self.id !== req.params.id) throw new HttpError(403, "Chỉ Super Admin được sửa tài khoản khác.");
      const b = req.body || {};
      if ("active" in b && !isSuper) throw new HttpError(403, "Chỉ Super Admin được khóa / mở tài khoản.");
      if ("active" in b && !b.active && self.id === req.params.id) throw new HttpError(400, "Không thể tự khóa tài khoản của mình.");
      if ("email" in b && !EMAIL_RE.test(String(b.email))) throw new HttpError(400, "Email không hợp lệ.");
      const sets: string[] = [];
      const vals: unknown[] = [];
      if ("name" in b) (sets.push("ho_ten = ?"), vals.push(String(b.name).trim()));
      if ("email" in b) (sets.push("email = ?"), vals.push(String(b.email).trim()));
      if ("phone" in b) (sets.push("so_dien_thoai = ?"), vals.push(String(b.phone || "").trim() || null));
      if ("avatar" in b) (sets.push("anh_dai_dien = ?"), vals.push(b.avatar || null));
      if ("active" in b) (sets.push("trang_thai_hoat_dong = ?"), vals.push(b.active ? 1 : 0));
      if (sets.length) {
        try {
          await pool.query(`UPDATE tai_khoan_quan_tri SET ${sets.join(", ")} WHERE ma_quan_tri = ?`, [...vals, req.params.id]);
        } catch (err: any) {
          if (err?.code === "ER_DUP_ENTRY") throw new HttpError(409, "Email quản trị đã tồn tại.");
          throw err;
        }
      }
      const admin = await getAdmin(req.params.id);
      if (!admin) throw new HttpError(404, "Không tìm thấy quản trị viên.");
      res.json(admin);
    })
  );

  r.delete(
    "/admins/:id",
    requireAdmin("super_admin"),
    wrap(async (req, res) => {
      const admin = await getAdmin(req.params.id);
      if (!admin) throw new HttpError(404, "Không tìm thấy quản trị viên.");
      if (admin.isOwner) throw new HttpError(403, "Không thể xóa tài khoản Super Admin.");
      await pool.query("DELETE FROM tai_khoan_quan_tri WHERE ma_quan_tri = ?", [req.params.id]);
      res.json({ ok: true });
    })
  );

  return r;
}

/** Bộ xử lý lỗi chung cho /api. */
export function apiErrorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err?.type === "entity.too.large") return res.status(413).json({ error: "Dữ liệu gửi lên quá lớn." });
  console.error("[API Error]", err);
  const dbDown = ["ECONNREFUSED", "ER_ACCESS_DENIED_ERROR", "ER_BAD_DB_ERROR", "ER_NO_SUCH_TABLE", "PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED"].includes(err?.code);
  res.status(dbDown ? 503 : 500).json({
    error: dbDown
      ? `Không kết nối được MySQL (${err.code}). Kiểm tra DB_USER / DB_PASSWORD / DB_NAME trong file .env.`
      : `Lỗi máy chủ: ${err?.message || "không xác định"}`,
  });
}
