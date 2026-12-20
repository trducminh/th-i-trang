# K&M Fashion: Chức năng được làm như thế nào và hoạt động ra sao

> Tài liệu này mô tả hệ thống **theo mã nguồn hiện tại** (16/12/2026).
> - Chức năng cần có và lộ trình: [plans.md](plans.md)
> - Tiến độ từng chức năng: [features.md](features.md)
>
> Mỗi chức năng gồm 3 phần: **Hoạt động** (người dùng thấy gì, hệ thống xử lý ra sao), **Cách làm** (kỹ thuật và quy tắc), **Mã nguồn** (file cần mở). Những điểm chưa hoàn chỉnh được gom ở [mục 15](#15-giới-hạn-hiện-tại).

## Mục lục

1. [Kiến trúc chung](#1-kiến-trúc-chung)
2. [Đăng nhập và phân quyền](#2-đăng-nhập-và-phân-quyền)
3. [Trang chủ, Hàng mới, Bán chạy](#3-trang-chủ-hàng-mới-bán-chạy)
4. [Danh sách, tìm kiếm, lọc sản phẩm](#4-danh-sách-tìm-kiếm-lọc-sản-phẩm)
5. [Chi tiết sản phẩm và đánh giá](#5-chi-tiết-sản-phẩm-và-đánh-giá)
6. [Bộ sưu tập và mua trọn bộ](#6-bộ-sưu-tập-và-mua-trọn-bộ)
7. [Giỏ hàng và mã giảm giá](#7-giỏ-hàng-và-mã-giảm-giá)
8. [Đặt hàng và thanh toán](#8-đặt-hàng-và-thanh-toán)
9. [Tài khoản thành viên](#9-tài-khoản-thành-viên)
10. [Stylist AI](#10-stylist-ai)
11. [Quản lý đơn hàng](#11-quản-lý-đơn-hàng)
12. [Quản lý sản phẩm và mã giảm giá](#12-quản-lý-sản-phẩm-và-mã-giảm-giá)
13. [Dashboard và quản trị viên](#13-dashboard-và-quản-trị-viên)
14. [Danh sách API và kiểm thử](#14-danh-sách-api-và-kiểm-thử)
15. [Giới hạn hiện tại](#15-giới-hạn-hiện-tại)

---

## 1. Kiến trúc chung

```
Trình duyệt (React)                    Server (Express)               Bên ngoài
┌──────────────────────┐  HTTP/JSON  ┌────────────────────┐
│ Các trang (View)     │ ──────────► │ /api/*             │ ──► MySQL
│   ↕                  │             │  đọc cookie        │ ──► Gemini (Stylist AI)
│ StoreContext (state) │ ◄────────── │  kiểm tra quyền    │ ──► SMTP (gửi email)
│   ↕ src/api.ts       │             │  xử lý, truy vấn   │
└──────────────────────┘             └────────────────────┘
```

**Khi mở website:**
1. Giao diện gọi `GET /api/bootstrap` để lấy sản phẩm, mã giảm giá đang dùng được, banner, bộ sưu tập. Nếu là admin thì có thêm danh sách quản trị viên và doanh thu theo tháng; đơn hàng chỉ trả cho vai trò đơn hàng và Super Admin.
2. Giao diện gọi `GET /api/auth/me` để khôi phục phiên đăng nhập từ cookie.
3. Dữ liệu được giữ trong `StoreContext`, mọi trang dùng chung. Nếu không kết nối được MySQL, trang hiện hướng dẫn khắc phục và nút "Thử lại".

**Các điểm kỹ thuật chính:**

| Phần | Cách làm |
|---|---|
| Chuyển trang | `react-router`. Mỗi trang có URL riêng, khai báo trong `src/utils/routes.ts`. URL lạ hiện "Không tìm thấy trang" |
| Cơ sở dữ liệu | Nhóm kết nối (pool) tối đa 10 kết nối. Giá trị người dùng nhập được truyền qua tham số `?` để chống SQL injection |
| Cập nhật schema | `server/migrate.ts` so sánh với database đang có và chỉ thêm cột, chỉ mục còn thiếu nên chạy lại nhiều lần vẫn an toàn |
| Thao tác nhiều bước | Chạy trong transaction: một bước lỗi thì hoàn tác toàn bộ |
| Báo lỗi | Server trả `{ "error": "..." }` kèm mã HTTP, giao diện hiện thành thông báo (toast) |
| Bảo mật HTTP | `helmet`, dữ liệu gửi lên tối đa 8MB mỗi lần |

**Nhóm bảng dữ liệu:**

| Nhóm | Bảng |
|---|---|
| Sản phẩm | `san_pham`, `bien_the_san_pham`, `danh_muc`, `thuong_hieu`, `danh_gia_san_pham` |
| Khách hàng | `khach_hang`, `ho_so_phong_cach` (số đo), `yeu_thich`, `gio_hang`, `chi_tiet_gio_hang` |
| Bán hàng | `don_hang`, `chi_tiet_don_hang`, `thanh_toan`, `ma_giam_gia` |
| Quản trị | `tai_khoan_quan_tri` |

> **Biến thể** là một cặp size + màu của sản phẩm, ví dụ "size M / Đen". Tồn kho được lưu theo từng biến thể. Tồn kho của sản phẩm là tổng các biến thể.

**Mã nguồn:** `server.ts`, `server/app.ts`, `server/db.ts`, `server/migrate.ts`, `src/App.tsx`, `src/context/StoreContext.tsx`, `src/api.ts`

---

## 2. Đăng nhập và phân quyền

**Hoạt động:**
1. Người dùng gửi email và mật khẩu.
2. Server so mật khẩu với bản mã hóa trong database.
3. Nếu đúng, server tạo JWT (chuỗi có chữ ký, chứa mã người dùng) và đặt vào cookie, hiệu lực 7 ngày.
4. Ở các yêu cầu sau, trình duyệt tự gửi cookie. Server kiểm tra chữ ký rồi mới xử lý.

**Cách làm:**
- **Mật khẩu:** mã hóa bằng bcrypt. Dữ liệu mẫu dùng SHA-256; khi đăng nhập đúng lần đầu, server tự đổi sang bcrypt.
- **Cookie:** khách dùng `km_customer`, quản trị dùng `km_admin`, hai phiên độc lập. Cookie đặt `httpOnly` nên JavaScript trên trang không đọc được.
- **Chống dò mật khẩu:** mỗi IP tối đa 30 lần trong 15 phút. Tài khoản admin sai 5 lần thì khóa 15 phút.
- **Phân quyền hai lớp:** giao diện ẩn menu không có quyền; server kiểm tra lại ở từng API. Chưa đăng nhập trả lỗi 401, sai quyền trả lỗi 403.
- **Khóa admin có hiệu lực ngay:** mỗi yêu cầu, server đọc lại trạng thái và vai trò của admin từ database. Admin bị khóa hoặc xóa mất quyền ngay và bị xóa cookie.

| Vai trò | Dashboard, hồ sơ cá nhân | Sản phẩm | Đơn hàng, mã giảm giá | Quản lý admin |
|---|:---:|:---:|:---:|:---:|
| `super_admin` | ✅ | ✅ | ✅ | ✅ |
| `orders` (đơn hàng & kho) | ✅ | ✅ | ✅ | |
| `stylist` (tư vấn viên) | ✅ | Chỉ xem | Chỉ xem đơn | |

**Quên mật khẩu (khách hàng):**
1. Khách nhập email. Server luôn trả cùng một kết quả, để người lạ không dò được email nào đã đăng ký.
2. Nếu email tồn tại, server gửi liên kết `/dat-lai-mat-khau?token=...`, hiệu lực 30 phút.
3. Khách nhập mật khẩu mới. Liên kết chỉ dùng được một lần vì khóa ký token có chứa mật khẩu cũ (đã mã hóa): đổi mật khẩu xong thì token cũ tự mất hiệu lực.

Chức năng này cần cấu hình `SMTP_*` trong `.env`. Khi chạy thử mà chưa cấu hình, nội dung email được in ra cửa sổ chạy server.

**Mã nguồn:** `server/auth.ts`, `server/mail.ts`, `src/utils/adminAccess.ts`, `ResetPasswordView.tsx`, `AdminLoginView.tsx`

---

## 3. Trang chủ, Hàng mới, Bán chạy

Ba trang dùng danh sách sản phẩm đã tải sẵn và lọc ngay trên trình duyệt. Sản phẩm bị ẩn không xuất hiện.

| Trang | Hoạt động |
|---|---|
| Trang chủ `/` | Banner tự chuyển sau 6 giây. Sản phẩm lọc theo nhóm (áo đầm, quần tây, phụ kiện), 8 sản phẩm mỗi trang |
| Hàng mới `/hang-moi` | Sản phẩm được đánh dấu mới hoặc có nhãn "MỚI", 6 sản phẩm mỗi trang |
| Bán chạy `/ban-chay` | Sản phẩm bán nhiều nhất trong 30 ngày gần nhất (hoặc được đánh dấu bán chạy). Có tab Nữ / Phụ kiện; sắp xếp theo số đã bán 30 ngày, điểm đánh giá hoặc giá |

**Tiêu chí "Bán chạy":**

| Mục | Quy định |
|---|---|
| Điều kiện | Thỏa 1 trong 2: quản trị viên bật cờ "Bán chạy", hoặc đã bán >= 1 chiếc trong 30 ngày gần nhất (không có ngưỡng tối thiểu) |
| Đơn được tính | Chỉ đơn ở trạng thái "Hoàn thành". Đơn chờ xử lý, đang giao, đã hủy không tính |
| Khoảng thời gian | 30 ngày gần nhất tính theo ngày đặt đơn (`ngay_dat`), tự trượt theo ngày hiện tại |
| Thứ tự | Số đã bán 30 ngày giảm dần (mặc định); 3 sản phẩm đầu lên bục Top 3 |

**Quy tắc xếp hạng** (xét riêng cho từng tab Toàn bộ / Nữ / Phụ kiện, theo thứ tự ưu tiên):

| # | Tình huống | Trang hiển thị | Ghi chú dưới tiêu đề |
|:---:|---|---|---|
| 1 | Bình thường: có đơn trong 30 ngày gần nhất | Sản phẩm đã bán trong 30 ngày, xếp từ bán nhiều nhất xuống. Sản phẩm được bật cờ "Bán chạy" vẫn có mặt; nếu bán ít thì nằm cuối danh sách | "Sản phẩm được mua nhiều nhất trong 30 ngày qua" |
| 2 | 30 ngày gần nhất không có đơn | Xếp theo số bán của 30 ngày liền trước đó (ngày 31 đến 60) | "30 ngày qua chưa có đơn hoàn thành. Đang xếp hạng theo số đã bán của 30 ngày trước đó" |
| 3 | Cả 60 ngày không có đơn | Chỉ hiện sản phẩm được bật cờ | "60 ngày qua chưa có đơn hoàn thành. Đang hiển thị các sản phẩm được cửa hàng chọn" |

> **Ví dụ** (hôm nay 16/12): "30 ngày gần nhất" là 16/11 - 16/12, "30 ngày liền trước đó" là 17/10 - 15/11. Tab Nữ có đơn trong tháng 12 thì dùng quy tắc 1; cùng lúc tab Phụ kiện không có đơn nào từ 16/11 thì dùng quy tắc 2.

**Hiển thị:** trang không hiện số đã bán, phần trăm hay tồn kho trên bục Top 3 và thẻ sản phẩm; số liệu chỉ dùng để xếp hạng. Số "Đã bán" ở trang chi tiết sản phẩm vẫn là tổng cộng dồn từ khi mở bán.

**Dữ liệu từ server:** mỗi sản phẩm có `soldLast30Days` (30 ngày gần nhất) và `soldPrev30Days` (ngày 31-60). Số ngày đặt bằng hằng `BESTSELLER_DAYS` trong `server/api.ts`.

**Cách làm:** số đã bán không nhập tay mà cộng từ các đơn "Hoàn thành". Nội dung banner và bộ sưu tập nằm trong `server/content.ts`, không nằm trong database.

**Mã nguồn:** `HomeView.tsx`, `NewArrivalsView.tsx`, `BestSellersView.tsx`, hàm `getProducts` trong `server/api.ts`

---

## 4. Danh sách, tìm kiếm, lọc sản phẩm

**Hoạt động:**
1. Khách gõ từ khóa hoặc chọn bộ lọc.
2. Điều kiện được ghi lên URL, ví dụ `/san-pham?category=quan-tay&size=M,L&sort=price-asc`.
3. URL thay đổi thì giao diện gọi `GET /api/products` với đúng các điều kiện đó.
4. Server lọc, sắp xếp, cắt trang rồi trả về danh sách cùng tổng số sản phẩm và số trang.

Nhờ điều kiện nằm trên URL, khách có thể chia sẻ link, tải lại trang hoặc bấm Back mà không mất bộ lọc.

| Điều kiện | Tham số | Ghi chú |
|---|---|---|
| Từ khóa | `q` | Tìm trong tên, SKU, chất liệu, danh mục, mô tả |
| Danh mục | `category` | |
| Khoảng giá | `min`, `max` | |
| Size | `size` | Nhiều size cách nhau bằng dấu phẩy; có một trong các size là đạt |
| Màu | `color` | So theo tên màu |
| Sắp xếp | `sort` | `newest`, `price-asc`, `price-desc`, `rating`, `bestseller` |
| Phân trang | `page`, `limit` | 8, 16 hoặc 24 sản phẩm mỗi trang |

**Cách làm:** ô tìm kiếm và ô giá chờ ngừng gõ 300ms mới cập nhật URL, tránh gọi server sau mỗi phím. Yêu cầu cũ bị hủy khi có yêu cầu mới, nên kết quả cũ không đè kết quả mới. Đổi bộ lọc thì quay về trang 1.

**Mã nguồn:** `ProductListView.tsx`, hàm `queryProducts` trong `server/api.ts`

---

## 5. Chi tiết sản phẩm và đánh giá

**Hoạt động:** khách xem nhanh trong cửa sổ bật lên, hoặc mở trang riêng `/san-pham/P01`. Trang gồm bộ ảnh, giá, số đã bán, mô tả, chất liệu, đánh giá và 4 sản phẩm cùng nhóm.

- **Chọn size và màu:** size hoặc màu hết hàng bị khóa. Đổi sang size không có màu đang chọn thì hệ thống tự chuyển sang màu còn hàng. Số lượng không vượt quá tồn kho.
- **Đánh giá:** chỉ khách có đơn "Hoàn thành" chứa sản phẩm mới được gửi; chọn 1-5 sao và viết ít nhất 5 ký tự. Chưa mua thì server trả lỗi 403. Điểm của sản phẩm là trung bình các đánh giá; chưa có đánh giá thì hiện 5 sao.

**Mã nguồn:** `ProductDetailView.tsx`, `ProductPurchase.tsx`, `ProductReviews.tsx`, `StoreModals.tsx`

---

## 6. Bộ sưu tập và mua trọn bộ

**Hoạt động:**
> Giao diện Mix & Match đã gỡ khỏi trang `/bo-suu-tap`. Phần dưới mô tả logic server còn giữ.

1. Trang `/bo-suu-tap` cho lọc bộ sưu tập theo mùa. Nút "Xem sản phẩm" mở trang sản phẩm lọc theo bộ sưu tập đó.
2. Khách chọn size cho từng món. Danh sách chỉ có size còn hàng, mặc định là M nếu còn.
3. Bấm "Mua trọn bộ": tất cả món được thêm vào giỏ, mỗi món giảm 10%. Một món hết size đã chọn thì không món nào được thêm.

**Cách làm:** mỗi dòng giỏ mua theo bộ có mã bộ phối (`lookSetId`). Khi đặt hàng, server kiểm tra sản phẩm có thật sự thuộc bộ đó rồi mới tính giảm 10%. Cùng một biến thể mua lẻ và mua theo bộ là hai dòng riêng vì khác giá.

**Mã nguồn:** `CollectionsView.tsx`, `server/content.ts`, hàm `addLookSetToCart` trong `StoreContext.tsx`

---

## 7. Giỏ hàng và mã giảm giá

**Nơi lưu giỏ:**

| Người dùng | Nơi lưu |
|---|---|
| Khách vãng lai | `localStorage` của trình duyệt, tải lại trang không mất |
| Thành viên | Như trên và trong database, tự lưu sau mỗi thay đổi 300ms, dùng được trên thiết bị khác |

**Khi đăng nhập:** giỏ vãng lai được gộp vào giỏ đã lưu. Dòng trùng nhau lấy số lượng **lớn hơn**, không cộng dồn, để đăng nhập lại nhiều lần không làm giỏ tăng gấp đôi. Đăng xuất thì giỏ trên trình duyệt được xóa, giỏ trong database vẫn còn.

**Quy tắc:**
- Mỗi dòng xác định bởi sản phẩm + size + màu (và bộ phối nếu có). Thêm trùng thì cộng số lượng.
- Giảm số lượng về 0 thì dòng đó bị xóa. Không tăng quá tồn kho.
- Giá trong giỏ của thành viên luôn lấy lại từ database.

**Cách tính tiền:**

```
Tạm tính  = tổng (đơn giá x số lượng)
Phí ship  = 0đ nếu tạm tính từ 1.000.000đ, ngược lại 45.000đ
Tổng tiền = tạm tính - giảm giá + phí ship
```

**Mã giảm giá** có hai loại: theo phần trăm (có thể đặt mức giảm tối đa) và theo số tiền (không vượt quá tạm tính). Mã chỉ dùng được khi đang bật, còn hạn, còn lượt và đơn đạt giá trị tối thiểu.

> **Ví dụ:** tạm tính 800.000đ, mã giảm 10%: giảm 80.000đ, phí ship 45.000đ, tổng 765.000đ.

**Mã nguồn:** `CartView.tsx`, `StoreContext.tsx`, hàm `getCart` và `saveCart` trong `server/api.ts`

---

## 8. Đặt hàng và thanh toán

Khách phải đăng nhập mới đặt được hàng. Chưa đăng nhập thì nút ở giỏ hàng mở cửa sổ đăng nhập, còn server trả lỗi 401.

**Phía khách, 3 bước:**
1. **Giỏ hàng:** xem lại sản phẩm, nhập mã giảm giá, chọn phương thức thanh toán.
2. **Thông tin giao hàng:** họ tên, số điện thoại, email, tỉnh/thành, địa chỉ, ghi chú.
3. **Hoàn tất:** hiện mã đơn và phần thanh toán.

**Phía server, khi nhận yêu cầu đặt hàng:**

```
Kiểm tra họ tên, SĐT, email, địa chỉ, phương thức thanh toán
   │
   ▼  Bắt đầu transaction
1. Khóa dòng tồn kho của từng biến thể
2. Kiểm tra còn kinh doanh, đủ hàng ─── không đạt ──► hoàn tác, báo lỗi
3. Lấy giá từ database, tính tạm tính
4. Kiểm tra mã giảm giá, tăng lượt đã dùng
5. Tính phí ship và tổng tiền
6. Tạo đơn #ORD-xxxx, lưu chi tiết đơn, trừ kho
7. Tạo khoản thanh toán "Đã thanh toán" (mọi phương thức), đơn ở trạng thái "Hoàn thành", cộng điểm tích lũy
8. Xóa giỏ trong database
   │
   ▼  Xác nhận transaction
Trả về đơn hàng và danh sách sản phẩm với tồn kho mới
```

**Vì sao làm vậy:**
- Trình duyệt chỉ gửi mã sản phẩm, size, màu, số lượng. Server tự tính tiền nên khách không thể sửa giá.
- Khóa dòng (`FOR UPDATE`) khiến hai người mua cùng lúc phải xử lý lần lượt, không bán vượt tồn kho.
- Chi tiết đơn lưu lại tên và giá lúc mua. Sau này sản phẩm đổi giá thì đơn cũ không thay đổi.

**Phương thức thanh toán:**

| Phương thức | Hoạt động | Khi nào thành "Đã thanh toán" |
|---|---|---|
| COD | Trả tiền khi nhận hàng (chưa có thanh toán thật) | Ngay khi đặt hàng |
| VietQR | Hiện mã QR có sẵn số tiền và mã đơn. Tài khoản nhận cấu hình bằng `VITE_VIETQR_*` | Ngay khi đặt hàng |
| Thẻ, ví điện tử | Chưa có cổng thật, không hỏi thông tin thẻ | Ngay khi đặt hàng |

Chưa có thanh toán thật nên mọi phương thức (kể cả COD) ghi "Đã thanh toán" ngay và đơn chuyển thẳng sang "Hoàn thành". Khách được cộng điểm, số đã bán của sản phẩm tăng ngay khi đặt.

**Mã nguồn:** `CartView.tsx`, `POST /orders` trong `server/api.ts`

---

## 9. Tài khoản thành viên

| Chức năng | Hoạt động |
|---|---|
| Đăng ký | Kiểm tra email, số điện thoại không trùng; mật khẩu từ 6 ký tự. Đăng ký xong được đăng nhập luôn |
| Lịch sử đơn | Server chỉ trả đơn của khách đang đăng nhập |
| Hủy đơn | Chỉ khi đơn còn "Chờ xác nhận" (đơn mới hoàn thành ngay nên không tự hủy được). Kho và lượt mã giảm giá được hoàn lại |
| Yêu thích | Bấm trái tim để lưu hoặc bỏ. Thành viên được lưu vào database; khách vãng lai lưu trong trình duyệt và được gộp vào tài khoản khi đăng nhập |
| Số đo | Chiều cao, cân nặng, ba vòng. Server từ chối số vô lý, ví dụ chiều cao ngoài 100-230cm. Stylist AI dùng số đo này |
| Tích điểm | Mỗi 10.000đ của đơn "Hoàn thành" được 1 điểm |

**Hạng thành viên** tự cập nhật theo tổng điểm: Tiêu chuẩn (dưới 300), Bạc (từ 300), Vàng (từ 1.000), VIP (từ 2.000).

> **Ví dụ:** đơn 1.850.000đ hoàn thành được cộng 185 điểm. Khách đang có 150 điểm sẽ thành 335 điểm và lên hạng Bạc.

**Mã nguồn:** `AccountView.tsx`, nhóm API `/customers/*` trong `server/api.ts`

---

## 10. Stylist AI

**Hoạt động:**
1. Khách gõ câu hỏi hoặc chọn câu gợi ý, có thể kèm ảnh.
2. Trình duyệt gửi câu hỏi, 8 tin nhắn gần nhất và ảnh lên `POST /api/stylist`.
3. Server lấy từ database danh sách sản phẩm đang bán (giá, chất liệu, màu, size còn hàng) và số đo của khách nếu đã đăng nhập.
4. Server gửi tất cả cho Gemini, yêu cầu trả về JSON: câu trả lời, một lời khuyên ngắn, tối đa 3 mã sản phẩm.
5. Server loại các mã không có trong danh mục rồi trả kết quả.
6. Widget hiện câu trả lời và thẻ sản phẩm để xem hoặc thêm vào giỏ.

**Cách làm:**
- Khóa `GEMINI_API_KEY` chỉ nằm ở server, trình duyệt không thấy.
- Lọc mã sản phẩm ở bước 5 để AI không gợi ý món không tồn tại.
- Mỗi IP tối đa 20 câu hỏi mỗi giờ (`STYLIST_RATE_LIMIT`). Ảnh tối đa 5MB, định dạng PNG, JPG, WEBP, HEIC.
- Model mặc định là `gemini-3.5-flash-lite`, đổi bằng `GEMINI_MODEL`.

**Mã nguồn:** `StylistAIWidget.tsx`, `server/stylist.ts`

---

## 11. Quản lý đơn hàng

**Hoạt động:** trang `/admin/don-hang` lọc đơn theo trạng thái, phương thức thanh toán, khoảng ngày (lọc ở server) và tìm theo mã đơn, tên, số điện thoại, email. Mở một đơn để xem chi tiết, đổi trạng thái, xác nhận đã nhận tiền hoặc in hóa đơn.

**Luồng trạng thái:**

| Từ | Được chuyển sang |
|---|---|
| Chờ xác nhận | Đang chuẩn bị, Đang giao hàng, Đã hủy |
| Đang chuẩn bị | Đang giao hàng, Đã hủy |
| Đang giao hàng | Hoàn thành, Đã hủy |
| Hoàn thành, Đã hủy | Không đổi được nữa |

Giao diện chỉ hiện các trạng thái hợp lệ và server kiểm tra lại lần nữa.

**Việc hệ thống tự làm khi đổi trạng thái:**
- **Đã hủy:** cộng lại tồn kho, trả lại lượt mã giảm giá, chuyển thanh toán thành "Hoàn tiền" (nếu đã trả) hoặc "Thất bại" (nếu chưa trả). "Hoàn tiền" chỉ là ghi nhận, nhân viên phải tự chuyển tiền cho khách.
- **Hoàn thành:** đánh dấu đã thanh toán, cộng điểm, cập nhật hạng thành viên. Số đã bán của sản phẩm tăng theo.

Hệ thống lưu lại quản trị viên đã xử lý đơn.

**Mã nguồn:** `AdminOrdersView.tsx`, `src/utils/orderFlow.ts`, hàm `changeOrderStatus` trong `server/api.ts`

---

## 12. Quản lý sản phẩm và mã giảm giá

### Sản phẩm

| Chức năng | Hoạt động |
|---|---|
| Danh sách | Tìm kiếm, lọc theo danh mục và trạng thái, sắp xếp theo giá hoặc tồn kho |
| Sửa nhanh | Sửa tên, giá và tồn kho từng biến thể. Chỉ gửi biến thể đã sửa, để không ghi đè tồn kho vừa thay đổi do có đơn mới |
| Thêm mới | Nhập thông tin, ảnh, size, màu và bảng tồn kho size x màu. Server tạo một biến thể cho mỗi cặp |
| Thêm nhiều | Đọc file CSV ngay trên trình duyệt, kiểm tra từng dòng và cho sửa trong bảng xem trước. Server kiểm tra lại rồi ghi tất cả trong một transaction, một dòng lỗi thì không ghi dòng nào |
| SKU | Kiểm tra trùng khi rời ô nhập và khi lưu |
| Ảnh | Tối đa 5 ảnh, mỗi ảnh 5MB. Lưu trong thư mục `uploads/` với tên ngẫu nhiên |
| Xóa | Sản phẩm chưa bán thì xóa hẳn. Sản phẩm đã có trong đơn thì chỉ bị ẩn, để giữ lịch sử đơn |

### Mã giảm giá

Trang `/admin/ma-giam-gia` cho tạo mã, bật/tắt và xóa. Một mã gồm loại giảm, giá trị, đơn tối thiểu, mức giảm tối đa, số lượt và thời hạn. Mã có 3-30 ký tự và không được trùng. Mã đã dùng trong đơn thì chỉ bị tắt, không xóa hẳn.

**Mã nguồn:** `AdminProductsView.tsx`, `AdminAddProductView.tsx`, `VariantStockTable.tsx`, `AdminCouponsView.tsx`, hàm `syncVariants` trong `server/api.ts`

---

## 13. Dashboard và quản trị viên

### Dashboard

Số liệu được tính bằng SQL trên đơn thật qua `GET /api/admin/stats`:

| Số liệu | Cách tính |
|---|---|
| Doanh thu, số đơn | Mọi đơn **trừ đơn đã hủy**, tức gồm cả đơn chưa giao xong |
| Kỳ ngày / tuần / tháng | 1 / 7 / 30 ngày, tính lùi từ **ngày có đơn gần nhất** (không phải hôm nay), so với kỳ liền trước |
| Giá trị trung bình | Doanh thu chia số đơn |
| Biểu đồ năm | 12 tháng của năm có đơn gần nhất |
| Top bán chạy | 5 sản phẩm bán nhiều nhất trong các đơn chưa hủy |
| Sắp hết hàng | Tồn kho dưới 20% của mức chuẩn. Mức chuẩn là 50, nên cảnh báo hiện khi còn dưới 10 chiếc |

Trang còn có danh sách đơn mới và đổi trạng thái đơn.

### Hồ sơ và quản trị viên

- **Hồ sơ:** sửa tên, email, số điện thoại, ảnh. Đổi mật khẩu phải nhập đúng mật khẩu cũ, mật khẩu mới từ 8 ký tự.
- **Mời quản trị viên** (chỉ `super_admin`):
  1. Nhập tên, email, vai trò, chi nhánh.
  2. Server tạo tài khoản với mật khẩu ngẫu nhiên không ai biết, rồi gửi email chứa liên kết đặt mật khẩu, hiệu lực 3 ngày, dùng một lần.
  3. Nếu không gửi được email, màn hình hiện liên kết để Super Admin tự chuyển cho người được mời.
- **Khóa và xóa** (chỉ `super_admin`): không tự khóa được mình, không xóa được tài khoản Super Admin.

**Mã nguồn:** `AdminDashboardView.tsx`, `AdminSettingsView.tsx`, hàm `getStats` và nhóm API `/admins` trong `server/api.ts`

---

## 14. Danh sách API và kiểm thử

Mọi đường dẫn đều bắt đầu bằng `/api`.

| API | Quyền | Việc làm |
|---|---|---|
| `GET /health` | Mọi người | Kiểm tra server đang chạy |
| `GET /bootstrap` | Mọi người | Dữ liệu ban đầu |
| `GET /auth/me` | Mọi người | Khôi phục phiên đăng nhập |
| `GET /products` | Mọi người | Lọc, phân trang sản phẩm |
| `GET /products/:id/reviews` | Mọi người | Xem đánh giá |
| `POST /products/:id/reviews` | Thành viên đã mua | Gửi đánh giá |
| `GET /products/check-sku` | Đơn hàng & kho | Kiểm tra SKU |
| `POST /products`, `PATCH /products/:id`, `POST /products/delete` | Đơn hàng & kho | Thêm, sửa, xóa sản phẩm |
| `POST /uploads` | Mọi admin | Tải ảnh lên |
| `GET /coupons` | Mọi người | Mã đang dùng được |
| `GET, POST /admin/coupons`, `PATCH, DELETE /admin/coupons/:id` | Đơn hàng & kho | Quản lý mã giảm giá |
| `POST /orders` | Thành viên | Đặt hàng |
| `GET /orders` | Đơn hàng & kho, tư vấn viên | Danh sách đơn |
| `PATCH /orders/:id/status`, `PATCH /orders/:id/payment` | Đơn hàng & kho | Đổi trạng thái, xác nhận đã nhận tiền |
| `POST /customers/register`, `/customers/login`, `/customers/logout` | Mọi người | Tài khoản khách |
| `POST /password/forgot`, `/password/reset` | Mọi người | Quên, đặt lại mật khẩu |
| `GET, PUT /customers/me/cart`, `POST /customers/me/cart/merge` | Thành viên | Đọc, lưu, gộp giỏ hàng |
| `GET /customers/me/orders`, `POST /customers/me/orders/:id/cancel` | Thành viên | Xem, hủy đơn |
| `PUT /customers/me/measurements` | Thành viên | Lưu số đo |
| `POST /customers/me/favorites`, `DELETE /customers/me/favorites/:productId` | Thành viên | Yêu thích |
| `POST /stylist` | Mọi người (có giới hạn lượt) | Hỏi Stylist AI |
| `GET /admin/stats` | Mọi admin | Số liệu Dashboard |
| `POST /admins/login`, `/admins/logout` | Mọi người | Phiên quản trị |
| `POST /admins/me/password` | Mọi admin | Đổi mật khẩu của mình |
| `GET /admins` | Mọi admin | Danh sách quản trị viên |
| `PATCH /admins/:id` | Chính mình hoặc Super Admin | Sửa hồ sơ; chỉ Super Admin được khóa, mở |
| `POST /admins`, `DELETE /admins/:id` | Super Admin | Mời, xóa quản trị viên |

`super_admin` dùng được mọi API dành cho quản trị.

**Kiểm thử:**

| Lệnh | Nội dung |
|---|---|
| `npm test` | Kiểm thử hàm và API: đặt hàng, hoàn kho, phân quyền, giỏ hàng, mã giảm giá, đặt lại mật khẩu |
| `npm run test:e2e` | Playwright điều khiển Chrome như người dùng thật: lọc sản phẩm, mua hàng, gộp giỏ, thao tác quản trị |

Cả hai tự tạo lại database `web_thoi_trang_ai_test`, không đụng database chính. Không chạy hai lệnh cùng lúc vì dùng chung database này.

---

## 15. Giới hạn hiện tại

**Chưa làm thật:**
- Thẻ, ví điện tử và VietQR chỉ là mô phỏng, không đối soát. Mọi đơn mới được coi là đã thanh toán và hoàn thành ngay, nên khách và admin không hủy được đơn mới; luồng trạng thái ở mục 11 chỉ còn áp dụng cho đơn cũ "Chờ xác nhận".
- Tab "Tạo tài khoản Quản trị" ở trang đăng nhập chỉ hiện thông báo, không gửi yêu cầu. Muốn thêm admin phải dùng chức năng mời.
- Dòng "Xác thực 2 bước đang kích hoạt" ở trang cài đặt chỉ là chữ trang trí.
- Lịch sử chat với Stylist AI mất khi tải lại trang; hai bảng `phien_chat_ai` và `tin_nhan_chat_ai` chưa được dùng.
- Chưa gửi email xác nhận đơn hàng.

**Lưu ý khi triển khai:**
- Bộ đếm giới hạn lượt gọi và khóa đăng nhập nằm trong bộ nhớ server, khởi động lại là mất.
- Phải đặt `JWT_SECRET`, `APP_URL` và `SMTP_*` (`SMTP_*` chưa có trong `.env.example`). Thiếu `JWT_SECRET` thì server không chạy ở chế độ production.
- Màu sản phẩm chỉ lưu tên. Mã màu hiển thị được suy ra từ tên, nên màu có tên lạ sẽ hiện màu xám.
