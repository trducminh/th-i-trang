# K&M Fashion: Theo dõi tiến độ chức năng

> Mô tả chi tiết từng chức năng: xem [plans.md](plans.md).
> Cập nhật lần cuối: 16/12/2026

## Chú thích

| Icon | Ý nghĩa |
|:---:|---|
| ✅ | **Đã xong:** hoạt động đầy đủ |
| 🟡 | **Làm một phần:** có giao diện hoặc API, nhưng còn thiếu một phần so với mô tả |
| ❌ | **Chưa làm** |

## Tổng quan

| | Số lượng |
|---|:---:|
| ✅ Đã xong | 88 |
| 🟡 Làm một phần | 0 |
| ❌ Chưa làm | 2 |
| **Tổng** | **90** |

> Dữ liệu lưu trong MySQL (`web_thoi_trang_ai`). Kiểm thử: `npm test` chạy 67 test (Vitest + Supertest), `npm run test:e2e` chạy 11 kịch bản Playwright, cả hai dùng database riêng `web_thoi_trang_ai_test`.

---

## 0. Nền tảng hệ thống

| Trạng thái | Chức năng | Ghi chú |
|:---:|---|---|
| ✅ | Server Express + Vite | `server.ts`, `server/app.ts` |
| ✅ | Giao diện Tailwind, thông báo (toast) | |
| ✅ | Kết nối cơ sở dữ liệu MySQL | `server/db.ts` |
| ✅ | Schema, script tạo bảng, dữ liệu mẫu | `database/`; `server/migrate.ts` tự thêm cột mới |
| ✅ | REST API cho sản phẩm, đơn hàng, coupon, người dùng | `server/api.ts` |
| ✅ | URL riêng cho từng trang (`react-router`) | `src/utils/routes.ts`; nút Back và tải lại trang hoạt động |
| ✅ | Kiểm tra dữ liệu đầu vào phía server | Đơn hàng, đăng ký, coupon, số đo, đánh giá, upload |

## A. Phía khách hàng

### 1. Trang chủ
| Trạng thái | Chức năng | Ghi chú |
|:---:|---|---|
| ✅ | Giao diện trang chủ, banner, khối điều hướng | |
| ✅ | Sản phẩm nổi bật / mới / bán chạy | Lấy từ DB qua `/api/bootstrap` |

### 2. Danh sách sản phẩm, tìm kiếm, lọc
| Trạng thái | Chức năng | Ghi chú |
|:---:|---|---|
| ✅ | Tìm kiếm theo từ khóa | Chạy ở server, từ khóa nằm trên URL (`?q=`) |
| ✅ | Lọc theo nhóm hàng, khoảng giá, size | Chạy ở server, thêm lọc theo màu |
| ✅ | Sắp xếp | |
| ✅ | Xem dạng lưới / danh sách, phân trang | |
| ✅ | Lọc và phân trang ở server | Trang danh sách gọi `GET /api/products` |
| ✅ | Đưa điều kiện lọc lên URL | VD `/san-pham?category=quan-tay&size=S,M&sort=price-asc` |

### 3. Chi tiết sản phẩm
| Trạng thái | Chức năng | Ghi chú |
|:---:|---|---|
| ✅ | Xem nhanh sản phẩm (Quick View), chọn size, màu, số lượng | Có nút "Xem trang chi tiết" |
| ✅ | Trang riêng `/san-pham/:id` | Bộ ảnh, biến thể, đánh giá, sản phẩm liên quan |
| ✅ | Không cho chọn size / màu đã hết hàng | Dựa trên tồn kho từng biến thể |
| ✅ | Đánh giá sản phẩm (gửi và xem) | Chỉ khách có đơn "Hoàn thành" chứa sản phẩm; server chặn 403 |

### 4. Hàng mới, Bán chạy, Bộ sưu tập
| Trạng thái | Chức năng | Ghi chú |
|:---:|---|---|
| ✅ | Trang Hàng mới | |
| ✅ | Trang Bán chạy (tab Nữ / Phụ kiện) | Xếp theo số bán nhiều nhất trong 30 ngày gần nhất (`soldLast30Days`), kèm sản phẩm bật cờ thủ công; 30 ngày không có đơn thì dùng 30 ngày trước đó (`soldPrev30Days`) |
| ✅ | Trang Bộ sưu tập, lọc theo mùa | Nút "Xem sản phẩm" mở `/san-pham?collection=<mã>` |
| ❌ | "Mua trọn bộ" giảm 10% (Mix & Match) | Đã gỡ giao diện vì bộ phối cố định trong `server/content.ts`, admin không thêm được. Logic giá ở server vẫn giữ |
| ✅ | `soldCount` tính từ đơn thật | Tổng số lượng trong các đơn "Hoàn thành" |

### 5. Giỏ hàng
| Trạng thái | Chức năng | Ghi chú |
|:---:|---|---|
| ✅ | Thêm, gộp theo sản phẩm + size + màu | |
| ✅ | Tăng / giảm / xóa món, xóa hết | |
| ✅ | Tính tạm tính, phí ship (miễn phí từ 1.000.000đ), tổng tiền | |
| ✅ | Mã giảm giá | Giảm theo % hoặc theo số tiền (cột `loai_giam`) |
| ✅ | Lưu giỏ khi tải lại trang (localStorage / DB) | Thành viên lưu DB, gộp giỏ khi đăng nhập; khách vãng lai lưu localStorage |
| ✅ | Chặn số lượng vượt tồn kho | Ở giỏ hàng và ở server khi đặt hàng |
| ✅ | Bảng `coupons` (hạn dùng, số lượt, đơn tối thiểu) | Bảng `ma_giam_gia` |
| ✅ | Tự áp mã giảm giá tốt nhất | `StoreContext`: chọn mã giảm nhiều nhất, khách vẫn nhập hoặc gỡ được |

### 6. Thanh toán
| Trạng thái | Chức năng | Ghi chú |
|:---:|---|---|
| ✅ | Quy trình 3 bước | Phải đăng nhập mới đặt được hàng; server chặn 401 |
| ✅ | Kiểm tra họ tên, số điện thoại, địa chỉ | Thêm kiểm tra định dạng email |
| ✅ | Đặt hàng, trang báo thành công | Lưu DB, trả mã `#ORD-xxxx` |
| ✅ | Thanh toán COD | Chưa có thanh toán thật: đặt xong là "Hoàn thành", "Đã thanh toán" |
| ✅ | VietQR | Ảnh QR thật (img.vietqr.io) có số tiền và mã đơn; chưa đối soát tiền thật nên ghi "Đã thanh toán" ngay khi đặt |
| ✅ | Thẻ / Ví điện tử | Chưa có cổng thật: ghi "Đã thanh toán" ngay khi đặt, không hỏi thông tin thẻ |
| ✅ | Server tính lại tổng tiền | Giá lấy từ DB, bỏ qua giá trình duyệt gửi lên |
| ✅ | Transaction tạo đơn, trừ kho | Lỗi giữa chừng thì rollback toàn bộ |

### 7. Tài khoản thành viên
| Trạng thái | Chức năng | Ghi chú |
|:---:|---|---|
| ✅ | Giao diện đăng nhập / đăng ký | Kiểm tra mật khẩu thật |
| ✅ | Mã hóa mật khẩu (bcrypt), phiên đăng nhập JWT | Cookie httpOnly; mật khẩu SHA-256 cũ tự chuyển sang bcrypt |
| ✅ | Trang tài khoản: thông tin, hạng, điểm | Dữ liệu từ DB |
| ✅ | Lịch sử đơn hàng | Chỉ đơn của khách đang đăng nhập |
| ✅ | Khách tự hủy đơn | Khi đơn còn "Chờ xác nhận"; hoàn kho. Đơn mới hoàn thành ngay nên chỉ áp dụng cho đơn cũ |
| ✅ | Danh sách yêu thích | Thành viên lưu DB; khách vãng lai lưu localStorage, gộp khi đăng nhập |
| ✅ | Lưu số đo | Lưu DB (`ho_so_phong_cach`) |
| ✅ | Tích điểm theo đơn hoàn thành | 1 điểm / 10.000đ; tự nâng hạng (Bạc 300, Vàng 1000, VIP 2000) |
| ✅ | Quên mật khẩu | Liên kết dùng một lần, hiệu lực 30 phút; gửi qua Gmail SMTP (`SMTP_*` trong `.env`), thử bằng `npm run mail:test` |

### 8. Stylist AI
| Trạng thái | Chức năng | Ghi chú |
|:---:|---|---|
| ✅ | Widget chat, gửi câu hỏi kèm lịch sử | |
| ✅ | Đính kèm ảnh để phân tích | |
| ✅ | Gọi Gemini, nhận JSON gợi ý sản phẩm | Cần `GEMINI_API_KEY` |
| ✅ | Thẻ sản phẩm gợi ý, thêm vào giỏ | |
| ✅ | Server tự lấy danh mục từ DB | Chỉ sản phẩm đang bán, kèm size còn hàng |
| ✅ | Gợi ý size theo số đo đã lưu | Gửi số đo của khách đã đăng nhập vào prompt |
| ✅ | Giới hạn số lần gọi và kích thước ảnh | 20 lần/giờ/IP (`STYLIST_RATE_LIMIT`), ảnh tối đa 5MB |
| ✅ | Kiểm tra tên model Gemini | `GEMINI_MODEL`, mặc định `gemini-3.5-flash-lite`; đã gọi thật cả câu hỏi và ảnh, thử bằng `npm run gemini:test` |

## B. Phía quản trị

### 9. Đăng nhập quản trị
| Trạng thái | Chức năng | Ghi chú |
|:---:|---|---|
| ✅ | Giao diện đăng nhập / đăng ký admin | Kiểm tra mật khẩu thật; vào bằng `/admin`, trang khách hàng không có nút liên kết |
| ✅ | Xác thực thật, khóa sau 5 lần sai | Khóa 15 phút; tài khoản bị tắt không vào được |
| ✅ | Phân quyền theo vai trò | Server đọc lại vai trò, trạng thái từ DB ở mỗi yêu cầu nên khóa / xóa có hiệu lực ngay; menu ẩn trang không có quyền. 3 vai trò: Super Admin, Đơn hàng & Kho (gộp từ 2 vai trò cũ), Tư vấn viên (chỉ xem sản phẩm, đơn hàng) |
| ✅ | Ghi lại thời điểm và IP đăng nhập | Cột `lan_dang_nhap_cuoi`, `ip_dang_nhap_cuoi` |

### 10. Dashboard
| Trạng thái | Chức năng | Ghi chú |
|:---:|---|---|
| ✅ | Giao diện thẻ số liệu, biểu đồ cột, đường, tròn | |
| ✅ | Số liệu doanh thu, số đơn | Theo ngày / tuần / tháng, so với kỳ trước |
| ✅ | Danh sách đơn mới, xem chi tiết, đổi trạng thái | Chỉ cho chọn trạng thái hợp lệ |
| ✅ | Số liệu tính bằng SQL | `GET /api/admin/stats` |
| ✅ | Cảnh báo sắp hết hàng | `stock < 20% maxStock` (maxStock = max(tồn kho, 50)) |

### 11. Quản lý sản phẩm
| Trạng thái | Chức năng | Ghi chú |
|:---:|---|---|
| ✅ | Danh sách, tìm kiếm, lọc theo trạng thái | Dữ liệu DB |
| ✅ | Sửa nhanh, bật/tắt hiển thị | Lưu DB |
| ✅ | Xóa nhiều sản phẩm cùng lúc | Sản phẩm đã có người mua không xóa được: tự chuyển sang Tạm ẩn và hiện thông báo cho quản trị viên |
| ✅ | Thêm sản phẩm (form đầy đủ) | Lưu DB |
| ✅ | Thêm nhiều sản phẩm từ file CSV | Nút "Thêm nhiều" ở trang thêm sản phẩm: chọn file CSV, xem trước và sửa dòng lỗi, tối đa 200 dòng/lần. Tồn kho ghi từng biến thể (`S/Đen:6\|M/Đen:4`), màu chỉ ghi tên. Một dòng lỗi thì không ghi dòng nào |
| ✅ | Chọn ảnh sản phẩm | Upload lên server (`/uploads`), tối đa 5MB |
| ✅ | Kiểm tra SKU không trùng | Kiểm tra khi rời ô SKU và khi lưu |
| ✅ | Tự tạo SKU theo danh mục | Server tạo mã kế tiếp khi lưu (vd `AB-0001`), form không hiện ô SKU |
| ✅ | Thêm danh mục / bộ sưu tập mới | Thêm ngay trong form thêm sản phẩm, lưu DB (`danh_muc`, `bo_suu_tap`) |
| ✅ | Tồn kho theo từng size / màu | Bảng nhập tồn kho từng biến thể ở form thêm và sửa nhanh |

### 12. Quản lý đơn hàng
| Trạng thái | Chức năng | Ghi chú |
|:---:|---|---|
| ✅ | Trang quản lý đơn riêng | Menu "Quản lý đơn hàng" |
| ✅ | Lọc theo trạng thái, ngày, phương thức thanh toán | Lọc ở server |
| ✅ | Kiểm tra luồng trạng thái, hoàn kho khi hủy | Hủy cũng hoàn lượt mã giảm giá |
| ✅ | In hóa đơn | Mở cửa sổ hóa đơn và lệnh in |
| ✅ | Quản lý mã giảm giá | Menu "Mã giảm giá": tạo, bật/tắt, xóa (mã đã dùng chỉ bị tắt) |

### 13. Cài đặt và quản lý quản trị viên
| Trạng thái | Chức năng | Ghi chú |
|:---:|---|---|
| ✅ | Sửa hồ sơ cá nhân | Lưu DB (tên, email, số điện thoại, ảnh) |
| ✅ | Đổi mật khẩu | Phải nhập đúng mật khẩu cũ |
| ✅ | Mời admin mới, chọn quyền | Bắt buộc số điện thoại; có chi nhánh; người được mời tự đặt mật khẩu qua liên kết (email, hoặc Super Admin chuyển tay khi chưa có SMTP) |
| ✅ | Yêu cầu cấp tài khoản quản trị | Nhân sự gửi yêu cầu ở trang đăng nhập admin (họ tên, email, số điện thoại, vai trò, mật khẩu). Super Admin duyệt / từ chối ở Cài đặt > Nhân sự; duyệt thì tạo tài khoản. Kết quả gửi email cho người yêu cầu |
| ✅ | Khóa / mở, xóa admin | Chỉ `super_admin`; không xóa được chủ sở hữu |

## C. Kiểm thử, triển khai, báo cáo

| Trạng thái | Chức năng | Ghi chú |
|:---:|---|---|
| ✅ | Kiểm thử API (Vitest + Supertest) | `tests/`, 58 test |
| ✅ | Kiểm thử luồng mua hàng (Playwright) | `npm run test:e2e`, 7 kịch bản, dùng Chrome trên máy |
| ✅ | Bảo mật (helmet, rate limit, truy vấn có tham số) | helmet tắt CSP vì Vite và ảnh ngoài |
| ❌ | Triển khai online | `npm run build` + `npm start` đã chạy được ở chế độ production; cần chọn nơi host và MySQL |
| ✅ | README hướng dẫn cài đặt | `README.md` |
| ✅ | ERD, sơ đồ use case, đặc tả API | [erd.md](erd.md), [use-case.md](use-case.md), [api.md](api.md) |

---

### Cách cập nhật
Khi làm xong một chức năng, đổi icon ở cột **Trạng thái** (❌ → 🟡 → ✅), ghi chú lại nếu cần, rồi cập nhật bảng **Tổng quan** ở đầu file.
