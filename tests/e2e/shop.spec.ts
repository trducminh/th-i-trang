import { TEST_ADMIN_PASSWORD, TEST_CUSTOMER_PASSWORD } from "../credentials";
import { expect, test, type Page } from "@playwright/test";

const addFromPage = async (page: Page, path: string) => {
  await page.goto(path);
  await page.getByRole("button", { name: "Thêm vào giỏ hàng ngay" }).click();
  await expect(page.getByText(/^Đã thêm/).first()).toBeVisible();
};

const loginCustomer = async (page: Page) => {
  await page.goto("/tai-khoan");
  await page.getByPlaceholder("Nhập email...").fill("baongoc@gmail.com");
  await page.locator('input[type="password"]').first().fill(TEST_CUSTOMER_PASSWORD);
  await page.locator('input[type="password"]').first().press("Enter");
  await expect(page.getByRole("heading", { name: /Xin chào/ })).toBeVisible();
};

const loginAdmin = async (page: Page, path: string) => {
  await page.goto(path);
  await page.getByPlaceholder(/Nhập email quản trị/).fill("admin@kmfashion.vn");
  await page.locator('input[type="password"]').fill(TEST_ADMIN_PASSWORD);
  await page.getByRole("button", { name: /Đăng nhập Quản trị/ }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("button", { name: /Tài khoản admin/ })).toBeVisible();
};

test("bộ lọc nằm trên URL, dùng được nút Back và tải lại trang", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Danh sách sản phẩm", exact: true }).first().click();
  await expect(page).toHaveURL(/\/san-pham$/);
  await page.getByRole("button", { name: /Quần Âu & Trousers/ }).click();
  await expect(page).toHaveURL(/category=quan-tay/);
  await page.getByRole("button", { name: "M", exact: true }).click();
  await expect(page).toHaveURL(/size=M/);
  const { items } = await (await page.request.get("/api/products?category=quan-tay&size=M")).json();
  expect(items.length).toBeGreaterThan(0);
  await expect(page.locator("article")).toHaveCount(items.length);
  await page.reload();
  await expect(page.locator("article")).toHaveCount(items.length);
  await page.goBack();
  await expect(page).not.toHaveURL(/size=M/);
  await page.goBack();
  await expect(page).not.toHaveURL(/category=/);
});

test("tìm kiếm đồng bộ với URL", async ({ page }) => {
  await page.goto("/san-pham?q=blazer");
  const box = page.getByPlaceholder(/Tìm kiếm thiết kế/);
  await expect(box).toHaveValue("blazer");
  await box.press("End");
  await box.pressSequentially(" xyz", { delay: 40 });
  await expect(page).toHaveURL(/q=blazer\+xyz/);
  await expect(box).toHaveValue("blazer xyz");
  await expect(page.getByText("Không tìm thấy thiết kế phù hợp")).toBeVisible();
  await page.getByRole("button", { name: "Xóa toàn bộ bộ lọc" }).click();
  await expect(page).toHaveURL(/\/san-pham\??$/);
  await expect(page.locator("article")).toHaveCount(8);
  await page.getByRole("spinbutton").first().fill("1000000");
  await expect(page).toHaveURL(/min=1000000/);
});

test("khách phải đăng nhập mới đặt được hàng, giỏ giữ nguyên, ví điện tử thanh toán ngay", async ({ page }) => {
  await addFromPage(page, "/san-pham/P01");
  await page.goto("/gio-hang");
  await page.getByPlaceholder(/Nhập mã giảm giá/).fill("MINH10");
  await page.getByRole("button", { name: "Áp dụng" }).click();
  await expect(page.getByText(/áp dụng thành công \(Giảm 10%\)/)).toBeVisible();
  await page.getByRole("radio", { name: /Ví điện tử/ }).check();
  await page.getByRole("button", { name: "Đăng nhập để đặt hàng" }).click();
  await page.getByPlaceholder("Email", { exact: true }).fill("baongoc@gmail.com");
  await page.getByPlaceholder("Mật khẩu", { exact: true }).fill(TEST_CUSTOMER_PASSWORD);
  await page.getByRole("button", { name: "Đăng Nhập", exact: true }).click();
  await page.getByRole("button", { name: /Tiến hành đặt hàng/ }).click();
  const fields = page.locator("main form").getByRole("textbox");
  await expect(fields.nth(3)).toHaveValue("");
  await fields.nth(0).fill("Khách E2E");
  await fields.nth(1).fill("0912345678");
  await fields.nth(3).fill("1 Lê Lợi, Quận 1");
  await page.getByRole("button", { name: "Hoàn tất đặt hàng" }).click();
  await expect(page.getByRole("heading", { name: "Đặt Hàng Thành Công" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Admin Portal/ })).toHaveCount(0);
  await expect(page.getByText("Đã thanh toán")).toBeVisible();
  await page.goto("/gio-hang");
  await expect(page.getByText("0 sản phẩm").first()).toBeVisible();
});

test("giỏ vãng lai được gộp vào tài khoản và còn lại ở lần đăng nhập sau", async ({ page }) => {
  await addFromPage(page, "/san-pham/P03");
  await loginCustomer(page);
  const cart = async () => (await page.request.get("/api/customers/me/cart")).json();
  const saved = await cart();
  expect(saved.some((i: { productId: string }) => i.productId === "P03")).toBe(true);
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("km_cart_v1"))).toBe("[]");
  await loginCustomer(page);
  expect(await cart()).toEqual(saved);
  await page.goto("/gio-hang");
  await expect(page.getByText("P03", { exact: false }).or(page.getByText(saved[0].name)).first()).toBeVisible();
});

test("quản trị: tạo mã giảm theo số tiền, sửa tồn kho từng biến thể", async ({ page }) => {
  await loginAdmin(page, "/admin");
  await page.goto("/admin/ma-giam-gia");
  await page.getByPlaceholder("VD: TET2027").fill("E2E50K");
  await page.getByLabel("Loại giảm").selectOption("amount");
  await page.getByRole("button", { name: "Tạo mã" }).click();
  await expect(page.getByRole("row", { name: /E2E50K/ })).toContainText("50.000");

  await page.goto("/admin/san-pham");
  await page.locator("tbody tr").filter({ hasText: "Blazer" }).first().getByRole("button").filter({ hasText: "edit" }).click();
  const cells = page.getByLabel(/^Tồn kho /);
  expect(await cells.count()).toBeGreaterThan(1);
  const other = await cells.nth(1).inputValue();
  await cells.first().fill("17");
  await page.getByRole("button", { name: "Lưu cập nhật" }).click();
  await expect(page.getByText("Đã cập nhật thông tin sản phẩm thành công.")).toBeVisible();
  await page.locator("tbody tr").filter({ hasText: "Blazer" }).first().getByRole("button").filter({ hasText: "edit" }).click();
  await expect(cells.first()).toHaveValue("17");
  await expect(cells.nth(1)).toHaveValue(other);
});

test("người được mời đặt mật khẩu qua liên kết rồi đăng nhập", async ({ page }) => {
  await loginAdmin(page, "/admin");
  const res = await page.request.post("/api/admins", { data: { name: "Mai", email: "mai@kmfashion.vn", phone: "0901234571", roleKey: "orders", branch: "Hà Nội Flagship Atelier" } });
  const { inviteUrl, admin } = await res.json();
  expect(admin.branch).toBe("Hà Nội Flagship Atelier");
  await page.goto(new URL(inviteUrl).pathname + new URL(inviteUrl).search);
  await page.getByLabel("Mật khẩu mới").fill("MatKhau@1");
  await page.getByLabel("Nhập lại mật khẩu").fill("MatKhau@1");
  await page.getByRole("button", { name: "Lưu mật khẩu" }).click();
  await expect(page).toHaveURL(/\/admin\/dang-nhap$/);
  const login = await page.request.post("/api/admins/login", { data: { email: "mai@kmfashion.vn", password: "MatKhau@1" } });
  expect(login.status()).toBe(200);
});

test("trang không tồn tại", async ({ page }) => {
  await page.goto("/khong-co");
  await expect(page.getByRole("heading", { name: "Không tìm thấy trang" })).toBeVisible();
  await page.goto("/san-pham/P999");
  await expect(page.getByRole("heading", { name: "Không tìm thấy sản phẩm" })).toBeVisible();
});

test("yêu thích của khách vãng lai còn sau khi tải lại và gộp vào tài khoản", async ({ page }) => {
  await page.goto("/san-pham/P05");
  await page.getByRole("button", { name: "Yêu thích" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Bỏ yêu thích" })).toBeVisible();
  await loginCustomer(page);
  await expect
    .poll(async () => (await (await page.request.get("/api/auth/me")).json()).customer.wishlist)
    .toContain("P05");
  await page.goto("/san-pham/P05");
  await expect(page.getByRole("button", { name: "Bỏ yêu thích" })).toBeVisible();
});

test("thêm hàng rồi đăng nhập ngay, không tải lại trang, không mất món", async ({ page }) => {
  await addFromPage(page, "/san-pham/P09");
  await page.getByTitle("Tài khoản cá nhân").click();
  await page.getByPlaceholder("Email", { exact: true }).fill("baongoc@gmail.com");
  await page.getByPlaceholder("Mật khẩu", { exact: true }).fill(TEST_CUSTOMER_PASSWORD);
  await page.getByRole("button", { name: "Đăng Nhập", exact: true }).click();
  await expect
    .poll(async () => JSON.stringify(await (await page.request.get("/api/customers/me/cart")).json()))
    .toContain('"P09"');
});

test("quản trị: nhập nhiều sản phẩm từ file CSV, sửa dòng lỗi trong bảng xem trước", async ({ page }) => {
  await loginAdmin(page, "/admin");
  await page.goto("/admin/san-pham/them");
  await page.getByRole("button", { name: "Thêm nhiều" }).click();
  const csv = [
    "name,category,price,originalPrice,sizes,colors,stock,image",
    "Kính E2E Một,kinh-mat,450000,500000,F|M,Đen|Nâu,F/Đen:6|M/nâu:2,/x.jpg",
    "Kính E2E Hai,kinh-mat,abc,,F,Nâu,F/Nâu:4,/x.jpg",
  ].join("\n");
  await page.getByTestId("bulk-file").setInputFiles({ name: "sp.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
  await expect(page.getByTestId("bulk-row")).toHaveCount(2);
  await expect(page.getByText("1 dòng có lỗi")).toBeVisible();
  const importBtn = page.getByRole("button", { name: "Nhập 2 sản phẩm" });
  await expect(importBtn).toBeDisabled();
  await page.getByTestId("bulk-row").nth(1).locator("input").nth(4).fill("380000");
  await expect(page.getByText("Tất cả hợp lệ")).toBeVisible();
  await importBtn.click();
  await expect(page.getByText("Đã nhập 2 sản phẩm.")).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/san-pham$/);
  await expect(page.getByText("Kính E2E Hai").first()).toBeVisible();
  const products = (await (await page.request.get("/api/products?pageSize=100&q=Kính E2E Một")).json()).items;
  expect(products[0].variants).toEqual(expect.arrayContaining([
    expect.objectContaining({ size: "F", color: "Đen", stock: 6 }),
    expect.objectContaining({ size: "F", color: "Nâu", stock: 0 }),
    expect.objectContaining({ size: "M", color: "Nâu", stock: 2 }),
  ]));
});

test("quản trị: file dữ liệu thử trong public/mau đọc đúng", async ({ page }) => {
  await loginAdmin(page, "/admin");
  await page.goto("/admin/san-pham/them");
  await page.getByRole("button", { name: "Thêm nhiều" }).click();
  await page.getByTestId("bulk-file").setInputFiles("public/mau/mau-nhap-san-pham-co-loi.csv");
  await expect(page.getByTestId("bulk-row")).toHaveCount(7);
  await expect(page.getByText("6 dòng có lỗi")).toBeVisible();
  await page.getByTestId("bulk-file").setInputFiles("public/mau/mau-nhap-san-pham-hop-le.csv");
  await expect(page.getByTestId("bulk-row")).toHaveCount(10);
  await expect(page.getByText("Tất cả hợp lệ")).toBeVisible();
  expect((await page.request.get("/mau/mau-nhap-san-pham-hop-le.csv")).status()).toBe(200);
  for (const f of ["du-lieu-1-thoi-trang.csv", "du-lieu-2-phu-kien.csv"]) {
    await page.getByTestId("bulk-file").setInputFiles(`public/mau/${f}`);
    await expect(page.getByTestId("bulk-row")).toHaveCount(5);
    await expect(page.getByText("Tất cả hợp lệ")).toBeVisible();
  }
});
