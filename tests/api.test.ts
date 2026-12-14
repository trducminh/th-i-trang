import fs from "fs";
import net from "net";
import path from "path";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { RowDataPacket } from "mysql2/promise";
import { createApiApp } from "../server/app";
import { pool } from "../server/db";
import { signResetToken } from "../server/auth";
import { TEST_ADMIN_PASSWORD, TEST_CUSTOMER_PASSWORD } from "./credentials";

const app = createApiApp();
const anon = () => request.agent(app);

async function q<T = any>(sql: string, params: unknown[] = []) {
  const [rows] = await pool.query<RowDataPacket[]>(sql, params);
  return rows as T[];
}
const stockOf = async (pid: number, size: string, color: string) =>
  Number((await q("SELECT so_luong_ton FROM bien_the_san_pham WHERE ma_san_pham=? AND kich_co=? AND mau_sac=?", [pid, size, color]))[0].so_luong_ton);

async function login(kind: "admins" | "customers", email: string, password: string) {
  const agent = request.agent(app);
  const res = await agent.post(`/api/${kind}/login`).send({ email, password });
  expect(res.status, JSON.stringify(res.body)).toBe(200);
  return agent;
}

const shipping = {
  customerName: "Nguyễn Test",
  customerPhone: "0912345678",
  customerEmail: "khachle@test.vn",
  shippingAddress: "1 Lê Lợi, Quận 1",
  city: "TP. Hồ Chí Minh",
  paymentMethod: "cod",
};

let superAdmin: request.Agent;
let ordersAdmin: request.Agent;
let inventoryAdmin: request.Agent;
let stylistAdmin: request.Agent;
let customer: request.Agent;

beforeAll(async () => {
  superAdmin = await login("admins", "admin@kmfashion.vn", TEST_ADMIN_PASSWORD);
  ordersAdmin = await login("admins", "bao.orders@kmfashion.vn", TEST_ADMIN_PASSWORD);
  inventoryAdmin = await login("admins", "lananh.inventory@kmfashion.vn", TEST_ADMIN_PASSWORD);
  stylistAdmin = await login("admins", "thaovy.stylist@kmfashion.vn", TEST_ADMIN_PASSWORD);
  customer = await login("customers", "baongoc@gmail.com", TEST_CUSTOMER_PASSWORD);
});

afterAll(async () => {
  await pool.end();
});

describe("nền tảng", () => {
  it("health", async () => {
    const res = await anon().get("/api/health");
    expect(res.body.ok).toBe(true);
  });
  it("API không tồn tại trả 404 JSON", async () => {
    const res = await anon().get("/api/khong-co");
    expect(res.status).toBe(404);
    expect(res.body.error).toBeTruthy();
  });
  it("bootstrap ẩn đơn hàng và admin với khách", async () => {
    const res = await anon().get("/api/bootstrap");
    expect(res.status).toBe(200);
    expect(res.body.products.length).toBeGreaterThan(10);
    expect(res.body.orders).toEqual([]);
    expect(res.body.admins).toEqual([]);
    expect(res.body.products[0].variants.length).toBeGreaterThan(0);
  });
  it("bootstrap trả đơn hàng cho admin", async () => {
    const res = await superAdmin.get("/api/bootstrap");
    expect(res.body.orders.length).toBeGreaterThan(0);
    expect(res.body.admins.length).toBe(4);
  });
  it("bootstrap chỉ trả đơn hàng cho vai trò được xem đơn", async () => {
    expect((await ordersAdmin.get("/api/bootstrap")).body.orders.length).toBeGreaterThan(0);
    for (const agent of [inventoryAdmin, stylistAdmin]) {
      const { body } = await agent.get("/api/bootstrap");
      expect(body.orders).toEqual([]);
      expect(body.admins.length).toBe(4);
    }
  });
});

describe("sản phẩm: lọc ở server", () => {
  it("phân trang 8 sản phẩm", async () => {
    const res = await anon().get("/api/products");
    expect(res.body.items).toHaveLength(8);
    expect(res.body.total).toBeGreaterThan(8);
  });
  it("lọc theo nhóm và giá", async () => {
    const res = await anon().get("/api/products?group=phu-kien&min=0&max=1000000&limit=48");
    expect(res.body.items.every((p: any) => p.filterGroup === "phu-kien" && p.price <= 1_000_000)).toBe(true);
  });
});

describe("xác thực và phân quyền", () => {
  it("mật khẩu SHA-256 cũ được nâng cấp sang bcrypt khi đăng nhập", async () => {
    const [row] = await q("SELECT mat_khau, lan_dang_nhap_cuoi, ip_dang_nhap_cuoi FROM tai_khoan_quan_tri WHERE email='admin@kmfashion.vn'");
    expect(row.mat_khau.startsWith("$2")).toBe(true);
    expect(row.lan_dang_nhap_cuoi).toBeTruthy();
    expect(row.ip_dang_nhap_cuoi).toBeTruthy();
  });
  it("cookie JWT khôi phục phiên", async () => {
    const res = await customer.get("/api/auth/me");
    expect(res.body.customer.profile.email).toBe("baongoc@gmail.com");
    expect(res.body.admin).toBeNull();
    const a = await superAdmin.get("/api/auth/me");
    expect(a.body.admin.roleKey).toBe("super_admin");
  });
  it("cookie là httpOnly", async () => {
    const res = await anon().post("/api/customers/login").send({ email: "baongoc@gmail.com", password: TEST_CUSTOMER_PASSWORD });
    expect(String(res.headers["set-cookie"])).toMatch(/km_customer=.*HttpOnly/i);
  });
  it("sai mật khẩu khách trả 401", async () => {
    const res = await anon().post("/api/customers/login").send({ email: "baongoc@gmail.com", password: "sai" });
    expect(res.status).toBe(401);
  });
  it("khóa đăng nhập admin sau 5 lần sai", async () => {
    const agent = anon();
    for (let i = 0; i < 5; i++) {
      const r = await agent.post("/api/admins/login").send({ email: "lock@kmfashion.vn", password: "x" });
      expect(r.status).toBe(401);
    }
    const locked = await agent.post("/api/admins/login").send({ email: "lock@kmfashion.vn", password: "x" });
    expect(locked.status).toBe(423);
  });
  it("chưa đăng nhập không đổi được trạng thái đơn", async () => {
    const res = await anon().patch("/api/orders/%23ORD-8901/status").send({ status: "Đã hủy" });
    expect(res.status).toBe(401);
  });
  it("quyền stylist không được thêm sản phẩm / xem đơn", async () => {
    expect((await stylistAdmin.post("/api/products").send({ name: "x", sku: "x", price: 1, image: "x" })).status).toBe(403);
    expect((await stylistAdmin.get("/api/orders")).status).toBe(403);
  });
  it("quyền kho không được xem đơn, quyền đơn không được sửa sản phẩm", async () => {
    expect((await inventoryAdmin.get("/api/orders")).status).toBe(403);
    expect((await ordersAdmin.patch("/api/products/P01").send({ price: 1 })).status).toBe(403);
  });
  it("tài khoản bị khóa không đăng nhập được", async () => {
    const created = await superAdmin.post("/api/admins").send({ name: "Tạm", email: "tam@kmfashion.vn", roleKey: "orders" });
    expect(created.status).toBe(201);
    const id = created.body.admin.id;
    expect((await anon().post("/api/admins/login").send({ email: "tam@kmfashion.vn", password: TEST_ADMIN_PASSWORD })).status).toBe(401);
    const token = new URL(created.body.inviteUrl).searchParams.get("token");
    expect((await anon().post("/api/password/reset").send({ token, password: "ngan" })).status).toBe(400);
    expect((await anon().post("/api/password/reset").send({ token, password: "TamThoi@1" })).body.kind).toBe("admin");
    await login("admins", "tam@kmfashion.vn", "TamThoi@1");
    await superAdmin.patch(`/api/admins/${id}`).send({ active: false });
    const res = await anon().post("/api/admins/login").send({ email: "tam@kmfashion.vn", password: "TamThoi@1" });
    expect(res.status).toBe(403);
    expect((await stylistAdmin.delete(`/api/admins/${id}`)).status).toBe(403);
    expect((await superAdmin.delete(`/api/admins/${id}`)).status).toBe(200);
  });
  it("khóa, đổi vai trò, xóa admin có hiệu lực ngay với cookie đang dùng", async () => {
    const created = await superAdmin.post("/api/admins").send({ name: "Phiên", email: "phien@kmfashion.vn", roleKey: "orders" });
    const id = created.body.admin.id;
    const token = new URL(created.body.inviteUrl).searchParams.get("token");
    // IP riêng để không dùng chung giới hạn số lần đăng nhập với các bài khác
    const ip = "10.9.9.9";
    await anon().post("/api/password/reset").set("X-Forwarded-For", ip).send({ token, password: "PhienMoi@1" });
    const [agent, other] = [anon(), anon()];
    for (const a of [agent, other]) {
      const res = await a.post("/api/admins/login").set("X-Forwarded-For", ip).send({ email: "phien@kmfashion.vn", password: "PhienMoi@1" });
      expect(res.status).toBe(200);
    }
    expect((await agent.get("/api/orders")).status).toBe(200);

    await q("UPDATE tai_khoan_quan_tri SET vai_tro = 'Quan ly kho' WHERE ma_quan_tri = ?", [id]);
    expect((await agent.get("/api/orders")).status).toBe(403);

    await superAdmin.patch(`/api/admins/${id}`).send({ active: false });
    const locked = await agent.get("/api/bootstrap");
    expect(locked.body.admins).toEqual([]);
    expect(String(locked.headers["set-cookie"])).toMatch(/km_admin=;/);
    expect((await agent.get("/api/admins")).status).toBe(401);

    await superAdmin.patch(`/api/admins/${id}`).send({ active: true });
    expect((await other.get("/api/admins")).status).toBe(200);
    await superAdmin.delete(`/api/admins/${id}`);
    expect((await other.get("/api/admins")).status).toBe(401);
  });
  it("không xóa được chủ sở hữu", async () => {
    expect((await superAdmin.delete("/api/admins/adm-1")).status).toBe(403);
  });
  it("đổi mật khẩu cần mật khẩu cũ", async () => {
    const agent = await login("admins", "thaovy.stylist@kmfashion.vn", TEST_ADMIN_PASSWORD);
    expect((await agent.post("/api/admins/me/password").send({ oldPassword: "sai", newPassword: "MoiMoi@2026" })).status).toBe(400);
    expect((await agent.post("/api/admins/me/password").send({ oldPassword: TEST_ADMIN_PASSWORD, newPassword: "MoiMoi@2026" })).status).toBe(200);
    await login("admins", "thaovy.stylist@kmfashion.vn", "MoiMoi@2026");
  });
  it("đăng ký lưu mật khẩu bcrypt và kiểm tra email", async () => {
    expect((await anon().post("/api/customers/register").send({ name: "A", email: "sai-email", password: "123456" })).status).toBe(400);
    const res = await anon().post("/api/customers/register").send({ name: "Khách Mới", email: "moi@test.vn", phone: "0987000111", password: "matkhau1" });
    expect(res.status).toBe(201);
    const [row] = await q("SELECT mat_khau FROM khach_hang WHERE email='moi@test.vn'");
    expect(row.mat_khau.startsWith("$2")).toBe(true);
  });
});

describe("đặt hàng", () => {
  it("chưa đăng nhập thì không đặt được hàng, kho giữ nguyên", async () => {
    const before = await stockOf(1, "M", "Đen Huyền");
    const res = await anon().post("/api/orders").send({
      ...shipping,
      items: [{ productId: "P01", size: "M", colorName: "Đen Huyền", quantity: 1 }],
    });
    expect(res.status).toBe(401);
    expect(await stockOf(1, "M", "Đen Huyền")).toBe(before);
  });
  it("server tính lại giá, bỏ qua giá gửi lên và trừ kho", async () => {
    const before = await stockOf(1, "M", "Đen Huyền");
    const res = await customer.post("/api/orders").send({
      ...shipping,
      items: [{ productId: "P01", size: "M", colorName: "Đen Huyền", quantity: 2, price: 1 }],
    });
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    expect(res.body.order.subtotal).toBe(2_500_000);
    expect(res.body.order.shippingFee).toBe(0);
    expect(res.body.order.total).toBe(2_500_000);
    expect(res.body.order.status).toBe("Chờ xác nhận");
    expect(await stockOf(1, "M", "Đen Huyền")).toBe(before - 2);
  });
  it("phí ship 45.000đ khi dưới 1 triệu", async () => {
    const res = await customer.post("/api/orders").send({
      ...shipping,
      items: [{ productId: "P03", size: "M", colorName: "Be Kem", quantity: 1 }],
    });
    expect(res.body.order.total).toBe(950_000 + 45_000);
  });
  it("chặn vượt tồn kho và giữ nguyên kho (rollback)", async () => {
    const before = await stockOf(3, "L", "Be Kem");
    const res = await customer.post("/api/orders").send({
      ...shipping,
      items: [
        { productId: "P01", size: "S", colorName: "Đen Huyền", quantity: 1 },
        { productId: "P03", size: "L", colorName: "Be Kem", quantity: before + 1 },
      ],
    });
    expect(res.status).toBe(409);
    expect(await stockOf(3, "L", "Be Kem")).toBe(before);
    expect(await stockOf(1, "S", "Đen Huyền")).toBe(4);
  });
  it("kiểm tra số điện thoại, email", async () => {
    const items = [{ productId: "P01", size: "M", colorName: "Đen Huyền", quantity: 1 }];
    expect((await customer.post("/api/orders").send({ ...shipping, customerPhone: "123", items })).status).toBe(400);
    expect((await customer.post("/api/orders").send({ ...shipping, customerEmail: "x@", items })).status).toBe(400);
  });
  it("mua trọn bộ lookbook giảm 10% mỗi món", async () => {
    const res = await customer.post("/api/orders").send({
      ...shipping,
      items: [{ productId: "P01", size: "L", colorName: "Đen Huyền", quantity: 1, lookSetId: "look-0" }],
    });
    expect(res.body.order.items[0].price).toBe(1_125_000);
    const bad = await customer.post("/api/orders").send({
      ...shipping,
      items: [{ productId: "P03", size: "S", colorName: "Be Kem", quantity: 1, lookSetId: "look-2" }],
    });
    expect(bad.status).toBe(400);
  });
  it("mã giảm giá: tính ở server, trừ lượt dùng", async () => {
    const [{ da_su_dung: before }] = await q("SELECT da_su_dung FROM ma_giam_gia WHERE ma_code='MINH10'");
    const res = await customer.post("/api/orders").send({
      ...shipping,
      coupon: "minh10",
      items: [{ productId: "P01", size: "XL", colorName: "Đen Huyền", quantity: 1 }],
    });
    expect(res.body.order.discount).toBe(125_000);
    const [{ da_su_dung: after }] = await q("SELECT da_su_dung FROM ma_giam_gia WHERE ma_code='MINH10'");
    expect(after).toBe(before + 1);
  });
});

describe("luồng trạng thái, hoàn kho, tích điểm", () => {
  let orderId: string;
  beforeAll(async () => {
    const res = await customer.post("/api/orders").send({
      ...shipping,
      items: [{ productId: "P01", size: "S", colorName: "Be Kem Linen", quantity: 1 }],
    });
    orderId = res.body.order.id;
  });
  const enc = (id: string) => encodeURIComponent(id);

  it("không cho nhảy thẳng từ Chờ xác nhận sang Hoàn thành", async () => {
    const res = await ordersAdmin.patch(`/api/orders/${enc(orderId)}/status`).send({ status: "Hoàn thành" });
    expect(res.status).toBe(409);
  });
  it("hoàn thành đơn cộng điểm, cập nhật đã bán", async () => {
    const [{ diem_tich_luy: before }] = await q("SELECT diem_tich_luy FROM khach_hang WHERE ma_khach_hang='KH001'");
    const soldBefore = (await anon().get("/api/bootstrap")).body.products.find((p: any) => p.id === "P01").soldCount;
    expect((await ordersAdmin.patch(`/api/orders/${enc(orderId)}/status`).send({ status: "Đang giao hàng" })).status).toBe(200);
    const done = await ordersAdmin.patch(`/api/orders/${enc(orderId)}/status`).send({ status: "Hoàn thành" });
    expect(done.body.status).toBe("Hoàn thành");
    expect(done.body.paymentStatus).toBe("Đã thanh toán");
    const [{ diem_tich_luy: after }] = await q("SELECT diem_tich_luy FROM khach_hang WHERE ma_khach_hang='KH001'");
    expect(after).toBe(before + 125);
    const soldAfter = (await anon().get("/api/bootstrap")).body.products.find((p: any) => p.id === "P01").soldCount;
    expect(soldAfter).toBe(soldBefore + 1);
    expect((await ordersAdmin.patch(`/api/orders/${enc(orderId)}/status`).send({ status: "Đã hủy" })).status).toBe(409);
  });
  it("admin hủy đơn thì hoàn kho và hoàn lượt mã", async () => {
    const res = await customer.post("/api/orders").send({
      ...shipping,
      coupon: "KM10",
      items: [{ productId: "P01", size: "XL", colorName: "Be Kem Linen", quantity: 2 }],
    });
    const before = await stockOf(1, "XL", "Be Kem Linen");
    const [{ da_su_dung: used }] = await q("SELECT da_su_dung FROM ma_giam_gia WHERE ma_code='KM10'");
    await ordersAdmin.patch(`/api/orders/${enc(res.body.order.id)}/status`).send({ status: "Đã hủy" });
    expect(await stockOf(1, "XL", "Be Kem Linen")).toBe(before + 2);
    const [{ da_su_dung: usedAfter }] = await q("SELECT da_su_dung FROM ma_giam_gia WHERE ma_code='KM10'");
    expect(usedAfter).toBe(used - 1);
  });
  it("xác nhận đã nhận tiền VietQR", async () => {
    const res = await customer.post("/api/orders").send({
      ...shipping,
      paymentMethod: "vietqr",
      items: [{ productId: "P03", size: "S", colorName: "Be Kem", quantity: 1 }],
    });
    expect(res.body.order.paymentStatus).toBe("Chờ thanh toán");
    const paid = await ordersAdmin.patch(`/api/orders/${enc(res.body.order.id)}/payment`).send({});
    expect(paid.body.paymentStatus).toBe("Đã thanh toán");
  });
  it("lọc đơn theo trạng thái và phương thức", async () => {
    const res = await ordersAdmin.get("/api/orders?status=" + encodeURIComponent("Đã hủy"));
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.every((o: any) => o.status === "Đã hủy")).toBe(true);
    const qr = await ordersAdmin.get("/api/orders?payment=vietqr");
    expect(qr.body.every((o: any) => o.paymentMethod === "vietqr")).toBe(true);
  });
});

describe("tài khoản khách", () => {
  it("chỉ thấy đơn của chính mình", async () => {
    const res = await customer.get("/api/customers/me/orders");
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.every((o: any) => o.customerId === "KH001")).toBe(true);
    expect((await anon().get("/api/customers/me/orders")).status).toBe(401);
  });
  it("tự hủy đơn Chờ xác nhận, không hủy được đơn của người khác", async () => {
    const mine = await customer.post("/api/orders").send({
      ...shipping,
      items: [{ productId: "P03", size: "M", colorName: "Đen Nhung", quantity: 1 }],
    });
    const before = await stockOf(3, "M", "Đen Nhung");
    const res = await customer.post(`/api/customers/me/orders/${encodeURIComponent(mine.body.order.id)}/cancel`);
    expect(res.body.order.status).toBe("Đã hủy");
    expect(await stockOf(3, "M", "Đen Nhung")).toBe(before + 1);
    const stranger = anon();
    expect((await stranger.post("/api/customers/register").send({ name: "Khách Khác", email: "khac@test.vn", phone: "0987000222", password: "matkhau1" })).status).toBe(201);
    const other = await stranger.post("/api/orders").send({
      ...shipping,
      items: [{ productId: "P03", size: "M", colorName: "Đen Nhung", quantity: 1 }],
    });
    expect((await customer.post(`/api/customers/me/orders/${encodeURIComponent(other.body.order.id)}/cancel`)).status).toBe(404);
  });
  it("lưu số đo vào DB", async () => {
    const res = await customer.put("/api/customers/me/measurements").send({ height: "165", weight: "52", bust: "84", waist: "64", hip: "90" });
    expect(res.body.profile.measurements.height).toBe("165 cm");
    const me = await customer.get("/api/auth/me");
    expect(me.body.customer.profile.measurements.hip).toBe("90 cm");
    expect((await customer.put("/api/customers/me/measurements").send({ height: "999" })).status).toBe(400);
  });
  it("yêu thích lưu theo phiên", async () => {
    await customer.post("/api/customers/me/favorites").send({ productId: "P05" });
    expect((await customer.get("/api/auth/me")).body.customer.wishlist).toContain("P05");
    await customer.delete("/api/customers/me/favorites/P05");
    expect((await customer.get("/api/auth/me")).body.customer.wishlist).not.toContain("P05");
  });
  it("gửi và xem đánh giá", async () => {
    expect((await anon().post("/api/products/P01/reviews").send({ rating: 5, content: "Rất đẹp" })).status).toBe(401);
    expect((await customer.post("/api/products/P01/reviews").send({ rating: 7, content: "Rất đẹp" })).status).toBe(400);
    const res = await customer.post("/api/products/P01/reviews").send({ rating: 4, content: "Vải mát, form chuẩn" });
    expect(res.status).toBe(201);
    const list = await anon().get("/api/products/P01/reviews");
    expect(list.body[0].content).toBe("Vải mát, form chuẩn");
    expect(list.body[0].verified).toBe(true);
  });
  it("chưa mua sản phẩm thì không được đánh giá", async () => {
    const [p] = await q(
      `SELECT ma_san_pham AS id FROM san_pham WHERE ma_san_pham NOT IN (
         SELECT bt.ma_san_pham FROM chi_tiet_don_hang ct
           JOIN don_hang dh ON dh.ma_don_hang = ct.ma_don_hang
           JOIN bien_the_san_pham bt ON bt.ma_bien_the = ct.ma_bien_the
          WHERE dh.ma_khach_hang = 'KH001' AND dh.trang_thai_don_hang = 'Hoan thanh') LIMIT 1`
    );
    const url = `/api/products/P${String(p.id).padStart(2, "0")}/reviews`;
    const before = (await anon().get(url)).body.length;
    expect((await customer.post(url).send({ rating: 5, content: "Chưa mua hàng" })).status).toBe(403);
    expect((await anon().get(url)).body.length).toBe(before);
  });
});

describe("quản lý sản phẩm", () => {
  const newProduct = {
    name: "Áo test", sku: "TEST-SKU-1", category: "ao-blazer", price: 500000, image: "/x.jpg",
    sizes: ["S", "M"], colors: [{ name: "Đen", hex: "#000" }], stock: 10, material: "Linen",
  };
  it("thêm sản phẩm, SKU không trùng, tồn kho theo biến thể", async () => {
    const res = await inventoryAdmin.post("/api/products").send(newProduct);
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    expect(res.body.variants).toHaveLength(2);
    expect((await inventoryAdmin.post("/api/products").send(newProduct)).status).toBe(409);
    expect((await inventoryAdmin.get("/api/products/check-sku?sku=TEST-SKU-1")).body.available).toBe(false);
    const upd = await inventoryAdmin.patch(`/api/products/${res.body.id}`).send({ variants: [{ size: "S", color: "Đen", stock: 7 }] });
    expect(upd.body.variants.find((v: any) => v.size === "S").stock).toBe(7);
  });
  it("xóa mềm sản phẩm đã có trong đơn, xóa hẳn sản phẩm chưa bán", async () => {
    const [{ ma_san_pham }] = await q("SELECT ma_san_pham FROM san_pham WHERE ma_sku='TEST-SKU-1'");
    const res = await inventoryAdmin.post("/api/products/delete").send({ ids: ["P01", `P${ma_san_pham}`] });
    expect(res.body).toMatchObject({ deleted: 1, hidden: 1, hiddenIds: ["P01"] });
    const [p1] = await q("SELECT dang_kinh_doanh FROM san_pham WHERE ma_san_pham=1");
    expect(p1.dang_kinh_doanh).toBe(0);
    await inventoryAdmin.patch("/api/products/P01").send({ active: true });
  });
  it("upload ảnh lên server", async () => {
    const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
    const res = await inventoryAdmin.post("/api/uploads").send({ dataUrl: `data:image/png;base64,${png}` });
    expect(res.status).toBe(201);
    const file = path.resolve("uploads", path.basename(res.body.url));
    expect(fs.existsSync(file)).toBe(true);
    expect((await anon().get(res.body.url)).status).toBe(200);
    fs.unlinkSync(file);
    expect((await inventoryAdmin.post("/api/uploads").send({ dataUrl: "data:text/plain;base64,AAAA" })).status).toBe(400);
    expect((await anon().post("/api/uploads").send({ dataUrl: `data:image/png;base64,${png}` })).status).toBe(401);
  });
});

describe("mã giảm giá (quản trị)", () => {
  it("tạo, sửa, xóa mã", async () => {
    const res = await ordersAdmin.post("/api/admin/coupons").send({ code: "test20", percent: 20, minOrder: 100000, usageLimit: 1, endsAt: "2099-01-01" });
    expect(res.status).toBe(201);
    expect(res.body.code).toBe("TEST20");
    expect((await ordersAdmin.post("/api/admin/coupons").send({ code: "TEST20", percent: 5 })).status).toBe(409);
    expect((await ordersAdmin.post("/api/admin/coupons").send({ code: "X1", percent: 500 })).status).toBe(400);
    const pub = await anon().get("/api/coupons");
    expect(pub.body.some((c: any) => c.code === "TEST20")).toBe(true);

    const order = await customer.post("/api/orders").send({
      ...shipping,
      coupon: "TEST20",
      items: [{ productId: "P03", size: "S", colorName: "Đen Nhung", quantity: 1 }],
    });
    expect(order.body.order.discount).toBe(190_000);
    const again = await customer.post("/api/orders").send({
      ...shipping,
      coupon: "TEST20",
      items: [{ productId: "P03", size: "S", colorName: "Đen Nhung", quantity: 1 }],
    });
    expect(again.status).toBe(400);

    const off = await ordersAdmin.patch(`/api/admin/coupons/${res.body.id}`).send({ active: false });
    expect(off.body.active).toBe(false);
    const del = await ordersAdmin.delete(`/api/admin/coupons/${res.body.id}`);
    expect(del.body.softDeleted).toBe(true);
    expect((await inventoryAdmin.get("/api/admin/coupons")).status).toBe(403);
  });
});

describe("dashboard", () => {
  it("số liệu tính từ SQL", async () => {
    const res = await stylistAdmin.get("/api/admin/stats?period=month");
    expect(res.status).toBe(200);
    expect(res.body.orders).toBeGreaterThan(0);
    expect(res.body.avgOrderValue).toBe(Math.round(res.body.revenue / res.body.orders));
    expect(res.body.topProducts.length).toBeGreaterThan(0);
    expect(Array.isArray(res.body.lowStock)).toBe(true);
    expect(res.body.lowStock.every((p: any) => p.stock < 0.2 * p.maxStock)).toBe(true);
    expect(res.body.revenueMonths).toHaveLength(12);
    expect((await anon().get("/api/admin/stats")).status).toBe(401);
  });
});

describe("Stylist AI", () => {
  it("từ chối ảnh lớn hơn 5MB", async () => {
    const big = Buffer.alloc(5 * 1024 * 1024 + 10).toString("base64");
    const res = await anon().post("/api/stylist").send({ message: "hi", imageData: big, imageMimeType: "image/png" });
    expect(res.status).toBe(413);
  });
  it("giới hạn số lần gọi theo IP", async () => {
    // STYLIST_RATE_LIMIT=3 trong môi trường kiểm thử; yêu cầu trên đã tính 1 lần
    for (let i = 0; i < 2; i++) expect((await anon().post("/api/stylist").send({})).status).toBe(400);
    expect((await anon().post("/api/stylist").send({})).status).toBe(429);
  });
});

describe("giỏ hàng thành viên", () => {
  const line = { productId: "P01", size: "L", colorName: "Be Kem Linen", quantity: 2 };
  it("lưu, gộp khi đăng nhập và xóa sau khi đặt hàng", async () => {
    expect((await anon().get("/api/customers/me/cart")).status).toBe(401);
    const saved = await customer.put("/api/customers/me/cart").send({ items: [line] });
    expect(saved.status, JSON.stringify(saved.body)).toBe(200);
    expect(saved.body).toHaveLength(1);
    expect(saved.body[0]).toMatchObject({ key: "P01-L-Be Kem Linen", price: 1_250_000, quantity: 2 });

    const merged = await customer.post("/api/customers/me/cart/merge").send({
      items: [
        { ...line, quantity: 1 },
        { ...line, quantity: 1, lookSetId: "look-0" },
        { productId: "P03", size: "S", colorName: "Be Kem", quantity: 999 },
        { productId: "P999", size: "S", colorName: "x", quantity: 1 },
      ],
    });
    const of = (id: string, look?: string) => merged.body.find((i: any) => i.productId === id && i.lookSetId === look);
    expect(merged.body).toHaveLength(3);
    expect(of("P01").quantity).toBe(2);
    expect(of("P01", "look-0").price).toBe(1_125_000);
    expect(of("P03").quantity).toBe(Math.min(99, await stockOf(3, "S", "Be Kem")));

    const order = await customer.post("/api/orders").send({ ...shipping, items: [{ ...line, quantity: 1 }] });
    expect(order.status, JSON.stringify(order.body)).toBe(201);
    expect((await customer.get("/api/customers/me/cart")).body).toEqual([]);
  });
});

describe("mã giảm theo số tiền", () => {
  it("tạo mã và trừ đúng số tiền, không vượt tạm tính", async () => {
    const res = await ordersAdmin.post("/api/admin/coupons").send({ code: "GIAM50K", type: "amount", amount: 50_000 });
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    expect(res.body).toMatchObject({ type: "amount", amount: 50_000, percent: 0 });
    expect((await ordersAdmin.post("/api/admin/coupons").send({ code: "SAI", type: "amount", amount: 0 })).status).toBe(400);
    const items = [{ productId: "P03", size: "S", colorName: "Đen Nhung", quantity: 1 }];
    const a = await customer.post("/api/orders").send({ ...shipping, coupon: "GIAM50K", items });
    expect(a.body.order.discount).toBe(50_000);
    expect(a.body.order.total).toBe(950_000 - 50_000 + 45_000);
    await ordersAdmin.post("/api/admin/coupons").send({ code: "GIAM99TR", type: "amount", amount: 99_000_000 });
    const b = await customer.post("/api/orders").send({ ...shipping, coupon: "GIAM99TR", items: [{ ...items[0], size: "M", colorName: "Be Kem" }] });
    expect(b.status, JSON.stringify(b.body)).toBe(201);
    expect(b.body.order.discount).toBe(950_000);
    expect(b.body.order.total).toBe(45_000);
  });
});

describe("thanh toán mô phỏng", () => {
  it("chỉ người có token của đơn mới thanh toán được, và chỉ một lần", async () => {
    const items = [{ productId: "P03", size: "L", colorName: "Đen Nhung", quantity: 1 }];
    const cod = await customer.post("/api/orders").send({ ...shipping, items });
    expect(cod.body.payToken).toBeUndefined();
    const { order, payToken } = (await customer.post("/api/orders").send({ ...shipping, paymentMethod: "ewallet", items })).body;
    expect(payToken).toBeTruthy();
    expect((await anon().post("/api/payments/simulate").send({ token: order.id, success: true })).status).toBe(400);
    const fail = await anon().post("/api/payments/simulate").send({ token: payToken, success: false });
    expect(fail.body).toMatchObject({ paid: false, order: { paymentStatus: "Chờ thanh toán" } });
    const ok = await anon().post("/api/payments/simulate").send({ token: payToken, success: true });
    expect(ok.body).toMatchObject({ paid: true, order: { paymentStatus: "Đã thanh toán" } });
    expect((await anon().post("/api/payments/simulate").send({ token: payToken, success: true })).status).toBe(409);
  });
});

describe("đặt lại mật khẩu", () => {
  it("không tiết lộ email có tồn tại hay không", async () => {
    const a = await anon().post("/api/password/forgot").send({ email: "moi@test.vn" });
    const b = await anon().post("/api/password/forgot").send({ email: "khong-co@test.vn" });
    expect(a.status).toBe(200);
    expect(a.body).toEqual(b.body);
  });
  it("liên kết đổi được mật khẩu đúng một lần", async () => {
    const [kh] = await q("SELECT ma_khach_hang, mat_khau FROM khach_hang WHERE email='moi@test.vn'");
    const token = signResetToken("reset-customer", kh.ma_khach_hang, kh.mat_khau, "30m");
    expect((await anon().post("/api/password/reset").send({ token: `${token}x`, password: "matkhau2" })).status).toBe(400);
    expect((await anon().post("/api/password/reset").send({ token, password: "123" })).status).toBe(400);
    expect((await anon().post("/api/password/reset").send({ token, password: "matkhau2" })).status).toBe(200);
    expect((await anon().post("/api/password/reset").send({ token, password: "matkhau3" })).status).toBe(400);
    await login("customers", "moi@test.vn", "matkhau2");
  });
});

describe("lọc sản phẩm theo nhiều điều kiện", () => {
  it("danh mục, nhiều size, màu, sắp xếp", async () => {
    const res = await anon().get("/api/products?category=ao-blazer&size=S,XL&sort=price-asc&limit=48");
    expect(res.body.items.length).toBeGreaterThan(0);
    expect(res.body.items.every((p: any) => p.category === "ao-blazer" && (p.sizes.includes("S") || p.sizes.includes("XL")))).toBe(true);
    const prices = res.body.items.map((p: any) => p.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });
});

/** Máy chủ SMTP giả trên máy: nhận một thư rồi trả về nội dung thô. */
async function fakeSmtp() {
  let received!: (raw: string) => void;
  const mail = new Promise<string>((r) => (received = r));
  const server = net.createServer((sock) => {
    let data: string | null = null;
    sock.on("error", () => undefined);
    sock.write("220 test\r\n");
    sock.on("data", (chunk) => {
      const text = chunk.toString();
      if (data !== null) {
        data += text;
        if (data.endsWith("\r\n.\r\n")) {
          received(data);
          data = null;
          sock.write("250 ok\r\n");
        }
      } else if (/^DATA/i.test(text)) {
        data = "";
        sock.write("354 go\r\n");
      } else if (/^QUIT/i.test(text)) sock.end("221 bye\r\n");
      else sock.write("250 ok\r\n");
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  return { port: (server.address() as net.AddressInfo).port, mail, close: () => server.close() };
}

describe("email quên mật khẩu", () => {
  it("thư gửi qua SMTP chứa liên kết đổi được mật khẩu", async () => {
    const smtp = await fakeSmtp();
    Object.assign(process.env, { SMTP_HOST: "127.0.0.1", SMTP_PORT: String(smtp.port), SMTP_USER: "", SMTP_FROM: "shop@test.vn" });
    try {
      const res = await anon().post("/api/password/forgot").send({ email: "moi@test.vn" });
      expect(res.body.mailConfigured).toBe(true);
      const raw = await smtp.mail;
      expect(raw).toMatch(/^To: moi@test\.vn/m);
      const body = raw.slice(raw.indexOf("\r\n\r\n") + 4).replace(/\r\n\.\r\n$/, "");
      const text = /base64/i.test(raw)
        ? Buffer.from(body, "base64").toString("utf8")
        : body.replace(/=\r\n/g, "").replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
      const token = text.match(/dat-lai-mat-khau\?token=([\w.%-]+)/)![1];
      expect((await anon().post("/api/password/reset").send({ token: decodeURIComponent(token), password: "quaemail1" })).status).toBe(200);
      await login("customers", "moi@test.vn", "quaemail1");
    } finally {
      process.env.SMTP_HOST = "";
      smtp.close();
    }
  });
});
