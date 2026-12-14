import crypto from "crypto";
import { describe, expect, it } from "vitest";
import { pointsOf, queryProducts, tierOf, ORDER_FLOW, PHONE_RE, EMAIL_RE } from "../server/api";
import { verifyPassword, hashPassword } from "../server/auth";
import { base64Bytes } from "../server/stylist";

const p = (over: Record<string, unknown>) =>
  ({
    id: "P01", sku: "SKU", name: "Áo", material: "Linen", active: true, filterGroup: "ao-dam",
    sizes: ["M"], colors: [{ name: "Đen", hex: "#000" }], price: 100, soldCount: 0, createdAt: "2026-01-01",
    ...over,
  }) as any;

describe("tích điểm và hạng thành viên", () => {
  it("1 điểm cho mỗi 10.000đ", () => {
    expect(pointsOf(9_999)).toBe(0);
    expect(pointsOf(1_250_000)).toBe(125);
  });
  it("hạng theo tổng điểm", () => {
    expect(tierOf(0)).toBe("Tieu chuan");
    expect(tierOf(300)).toBe("Bac");
    expect(tierOf(1000)).toBe("Vang");
    expect(tierOf(2000)).toBe("VIP");
  });
});

describe("luồng trạng thái đơn", () => {
  it("không cho đi tắt hoặc mở lại đơn đã đóng", () => {
    expect(ORDER_FLOW["Cho xac nhan"]).not.toContain("Hoan thanh");
    expect(ORDER_FLOW["Hoan thanh"]).toEqual([]);
    expect(ORDER_FLOW["Da huy"]).toEqual([]);
  });
});

describe("kiểm tra định dạng", () => {
  it("số điện thoại", () => {
    expect(PHONE_RE.test("0912345678")).toBe(true);
    expect(PHONE_RE.test("+84912345678")).toBe(true);
    expect(PHONE_RE.test("12345")).toBe(false);
  });
  it("email", () => {
    expect(EMAIL_RE.test("a@b.vn")).toBe(true);
    expect(EMAIL_RE.test("a@b")).toBe(false);
  });
});

describe("queryProducts", () => {
  const all = [
    p({ id: "P01", name: "Áo blazer", price: 1_000_000, sizes: ["M", "L"], createdAt: "2026-01-02", soldCount: 5 }),
    p({ id: "P02", name: "Quần tây", sku: "QT-1", filterGroup: "quan-tay", price: 500_000, createdAt: "2026-01-03" }),
    p({ id: "P03", name: "Túi da", filterGroup: "phu-kien", price: 3_000_000, soldCount: 9 }),
    p({ id: "P04", name: "Ẩn", active: false }),
  ];
  it("bỏ sản phẩm ẩn, lọc nhóm, giá, size, từ khóa", () => {
    expect(queryProducts(all, {}).total).toBe(3);
    expect(queryProducts(all, { group: "quan-tay" }).items.map((x) => x.id)).toEqual(["P02"]);
    expect(queryProducts(all, { min: "600000", max: "2000000" }).items.map((x) => x.id)).toEqual(["P01"]);
    expect(queryProducts(all, { size: "L" }).items.map((x) => x.id)).toEqual(["P01"]);
    expect(queryProducts(all, { q: "qt-1" }).items.map((x) => x.id)).toEqual(["P02"]);
  });
  it("sắp xếp và phân trang", () => {
    expect(queryProducts(all, { sort: "price-asc" }).items[0].id).toBe("P02");
    expect(queryProducts(all, { sort: "bestseller" }).items[0].id).toBe("P03");
    const page2 = queryProducts(all, { limit: "2", page: "2" });
    expect(page2.items).toHaveLength(1);
    expect(page2.totalPages).toBe(2);
  });
});

describe("mật khẩu", () => {
  it("chấp nhận SHA-256 cũ và yêu cầu nâng cấp", async () => {
    const sha = crypto.createHash("sha256").update("mat-khau-cu").digest("hex");
    expect(await verifyPassword(sha, "mat-khau-cu")).toEqual({ ok: true, needsUpgrade: true });
    expect((await verifyPassword(sha, "sai")).ok).toBe(false);
  });
  it("bcrypt", async () => {
    const h = await hashPassword("matkhau1");
    expect(h.startsWith("$2")).toBe(true);
    expect(await verifyPassword(h, "matkhau1")).toEqual({ ok: true, needsUpgrade: false });
  });
});

describe("base64Bytes", () => {
  it("tính đúng kích thước ảnh", () => {
    const buf = Buffer.alloc(1000, 1);
    expect(base64Bytes(`data:image/png;base64,${buf.toString("base64")}`)).toBe(1000);
  });
});
