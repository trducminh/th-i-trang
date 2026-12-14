# K&M Fashion: Đặc tả API

- Địa chỉ gốc: `/api`. Dữ liệu gửi và nhận đều là JSON.
- Đăng nhập bằng cookie httpOnly: `km_customer` (thành viên), `km_admin` (quản trị), hiệu lực 7 ngày.
- Khi lỗi, API trả `{ "error": "nội dung" }` với mã: `400` dữ liệu sai, `401` chưa đăng nhập, `403` không có quyền, `404` không tìm thấy, `409` xung đột (hết hàng, trùng SKU, sai luồng trạng thái), `413` quá lớn, `423` tài khoản tạm khóa, `429` gọi quá nhiều, `503` mất kết nối MySQL.
- Cột **Quyền**: `super_admin` gọi được tất cả API quản trị.

## Chung

| API | Quyền | Mô tả |
|---|---|---|
| `GET /health` | Công khai | Kiểm tra server |
| `GET /bootstrap` | Công khai | Dữ liệu khởi động. Admin, doanh thu chỉ trả cho quản trị; đơn hàng chỉ trả cho `orders`, `super_admin` |
| `GET /auth/me` | Công khai | `{ customer, admin }` của phiên hiện tại, hoặc `null` |

## Sản phẩm

| API | Quyền | Mô tả |
|---|---|---|
| `GET /products` | Công khai | Lọc và phân trang, xem tham số bên dưới |
| `GET /products/:id/reviews` | Công khai | 50 đánh giá mới nhất |
| `POST /products/:id/reviews` | Thành viên đã mua | `{ rating: 1-5, content }` |
| `GET /products/check-sku?sku=&exclude=` | `inventory` | `{ available }` |
| `POST /products` | `inventory` | Thêm sản phẩm. `variants: [{ size, color, stock }]` là tồn kho từng biến thể |
| `PATCH /products/:id` | `inventory` | Sửa các trường được gửi lên |
| `POST /products/delete` | `inventory` | `{ ids }`. Sản phẩm đã có trong đơn chỉ bị ẩn |
| `POST /uploads` | Mọi admin | `{ dataUrl }` ảnh PNG, JPG, WEBP, GIF tối đa 5MB. Trả `{ url }` |

Tham số của `GET /products` (cũng là tham số trên URL trang `/san-pham`):

| Tham số | Ý nghĩa |
|---|---|
| `q` | Từ khóa: tên, SKU, chất liệu, danh mục, mô tả |
| `category` | `ao-blazer`, `quan-tay`, `vay-dam`, `trang-suc`, `kinh-mat`, `tui-xach`, `phu-kien` |
| `group` | `ao-dam`, `quan-tay`, `phu-kien` |
| `min`, `max` | Khoảng giá (đ) |
| `size` | Một hoặc nhiều size, cách nhau dấu phẩy: `S,M` |
| `color` | Một phần tên màu: `xanh` |
| `sort` | `newest` (mặc định), `price-asc`, `price-desc`, `rating`, `bestseller` |
| `page`, `limit` | Trang và số sản phẩm mỗi trang (mặc định 8, tối đa 48) |

Trả về `{ items, total, page, pageSize, totalPages }`.

## Đơn hàng và thanh toán

| API | Quyền | Mô tả |
|---|---|---|
| `POST /orders` | Thành viên | Đặt hàng. Trả `{ order, products, payToken? }` |
| `POST /payments/simulate` | Người có `payToken` | `{ token, success }`. Cổng mô phỏng cho thẻ / ví, tắt bằng `PAYMENT_SIMULATION=off` |
| `GET /orders?status=&payment=&from=&to=` | `orders` | Lọc đơn |
| `PATCH /orders/:id/status` | `orders` | `{ status }`, phải đúng luồng trạng thái |
| `PATCH /orders/:id/payment` | `orders` | Xác nhận đã nhận tiền |

Ví dụ `POST /orders`:

```json
{
  "customerName": "Nguyễn An",
  "customerPhone": "0912345678",
  "customerEmail": "an@example.com",
  "shippingAddress": "1 Lê Lợi, Quận 1",
  "city": "TP. Hồ Chí Minh",
  "paymentMethod": "cod",
  "coupon": "MINH10",
  "items": [{ "productId": "P01", "size": "M", "colorName": "Đen Huyền", "quantity": 1 }]
}
```

`paymentMethod`: `cod`, `vietqr`, `card`, `ewallet`. Món mua theo bộ thêm `lookSetId`. Server luôn tự tính giá, không dùng giá do trình duyệt gửi.

## Mã giảm giá

| API | Quyền | Mô tả |
|---|---|---|
| `GET /coupons` | Công khai | Các mã đang dùng được |
| `GET /admin/coupons` | `orders` | Tất cả mã |
| `POST /admin/coupons` | `orders` | `{ code, type: "percent", percent }` hoặc `{ code, type: "amount", amount }`, thêm `minOrder`, `maxDiscount`, `usageLimit`, `startsAt`, `endsAt`, `description` |
| `PATCH /admin/coupons/:id` | `orders` | Sửa, bật / tắt (`active`) |
| `DELETE /admin/coupons/:id` | `orders` | Mã đã dùng trong đơn chỉ bị tắt |

## Thành viên

| API | Quyền | Mô tả |
|---|---|---|
| `POST /customers/register` | Công khai | `{ name, email, phone, password }` |
| `POST /customers/login` | Công khai | `{ email, password }` |
| `POST /customers/logout` | Công khai | Xóa cookie |
| `POST /password/forgot` | Công khai | `{ email }`. Trả lời giống nhau dù email có tồn tại hay không |
| `POST /password/reset` | Người có liên kết | `{ token, password }`. Dùng cho cả khách và admin được mời |
| `GET /customers/me/orders` | Thành viên | Đơn của chính mình |
| `POST /customers/me/orders/:id/cancel` | Thành viên | Hủy đơn "Chờ xác nhận" |
| `GET /customers/me/cart` | Thành viên | Giỏ hàng đã lưu |
| `PUT /customers/me/cart` | Thành viên | `{ items }`, thay toàn bộ giỏ |
| `POST /customers/me/cart/merge` | Thành viên | `{ items }`, gộp giỏ vãng lai khi đăng nhập |
| `PUT /customers/me/measurements` | Thành viên | `{ height, weight, bust, waist, hip }` |
| `POST /customers/me/favorites` | Thành viên | `{ productId }` |
| `DELETE /customers/me/favorites/:productId` | Thành viên | Bỏ yêu thích |

## Quản trị viên

| API | Quyền | Mô tả |
|---|---|---|
| `POST /admins/login` | Công khai | Sai 5 lần thì khóa 15 phút |
| `POST /admins/logout` | Công khai | Xóa cookie |
| `POST /admins/me/password` | Mọi admin | `{ oldPassword, newPassword }` |
| `GET /admins` | Mọi admin | Danh sách quản trị viên |
| `POST /admins` | `super_admin` | Mời admin `{ name, email, roleKey, branch }`. Trả `{ admin, emailSent, inviteUrl? }` |
| `PATCH /admins/:id` | Chính mình hoặc `super_admin` | Sửa hồ sơ. Khóa / mở (`active`) chỉ `super_admin` |
| `DELETE /admins/:id` | `super_admin` | Không xóa được chủ sở hữu |
| `GET /admin/stats?period=day\|week\|month` | Mọi admin | Số liệu Dashboard |

## Stylist AI

| API | Quyền | Mô tả |
|---|---|---|
| `POST /stylist` | Công khai | Câu hỏi, lịch sử và ảnh (tối đa 5MB). Trả `{ reply, stylingNote, recommendedIds }`. Giới hạn 20 lần/giờ mỗi IP |
