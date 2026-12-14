# K&M Fashion: Kế hoạch & Mô tả chức năng

> Tài liệu mô tả **mỗi chức năng làm gì** và **hoạt động như thế nào**.
> Trạng thái hoàn thành của từng chức năng: xem [features.md](features.md).

---

## Người dùng hệ thống

| Vai trò | Được làm gì |
|---|---|
| **Khách vãng lai** | Xem sản phẩm, thêm vào giỏ, dùng Stylist AI |
| **Thành viên** | Như khách vãng lai, thêm: đặt hàng, lưu sản phẩm yêu thích, xem lịch sử đơn, lưu số đo, tích điểm |
| **Quản trị viên** | Quản lý sản phẩm, đơn hàng, tài khoản. Chia 4 quyền: `super_admin`, `inventory` (kho), `orders` (đơn hàng), `stylist` |

---

## A. PHÍA KHÁCH HÀNG

### 1. Trang chủ
- **Làm gì:** giới thiệu thương hiệu, sản phẩm nổi bật, bộ sưu tập mới, lối vào Stylist AI.
- **Hoạt động:** khi mở trang, hệ thống lấy sản phẩm `isNew` và `isBestseller` để hiển thị. Bấm vào một khối sẽ chuyển sang trang tương ứng.
- **Cần làm:** lấy dữ liệu từ cơ sở dữ liệu (DB) thay cho mock data.

### 2. Danh sách sản phẩm, tìm kiếm, lọc
- **Làm gì:** khách tìm được sản phẩm muốn mua.
- **Hoạt động:**
  1. Khách gõ từ khóa ở thanh tìm kiếm trên header. Hệ thống so khớp với tên, SKU và chất liệu.
  2. Bộ lọc gồm nhóm hàng (áo đầm / quần tây / phụ kiện), khoảng giá (0 – 3.500.000đ), size, màu.
  3. Sắp xếp theo mới nhất, giá tăng hoặc giảm, bán chạy.
  4. Hiển thị dạng lưới hoặc danh sách, 8 sản phẩm mỗi trang.
- **Cần làm:** chuyển việc lọc về server (`GET /api/products?q=&group=&min=&max=&size=&page=`) và đưa điều kiện lọc lên URL để có thể chia sẻ link.

### 3. Chi tiết sản phẩm
- **Làm gì:** xem kỹ một sản phẩm trước khi mua.
- **Hoạt động:** đường dẫn có dạng `/san-pham/:id`. Trang hiển thị bộ ảnh, giá (giá gốc nếu đang giảm), chất liệu, mô tả, các size và màu, tồn kho, đánh giá. Khách chọn size và màu rồi bấm "Thêm vào giỏ". Size hoặc màu đã hết hàng thì không chọn được.

### 4. Hàng mới, Bán chạy, Bộ sưu tập (Lookbook)
- **Hàng mới:** các sản phẩm có `isNew`, sắp theo ngày tạo.
- **Bán chạy:** xếp hạng theo `soldCount`, có 2 tab là Nữ và Phụ kiện.
- **Bộ sưu tập:** lọc theo mùa (SS25, FW24, Capsule, Evening). Mỗi bộ trang phục phối sẵn (look) có ảnh với các điểm bấm trên từng món đồ.
  - **"Mua trọn bộ":** thêm tất cả món trong look vào giỏ, **mỗi món giảm 10%**.
- **Cần làm:** tính `soldCount` từ các đơn đã hoàn thành. Cho phép khách chọn size thay vì gán cố định size M.

### 5. Giỏ hàng
- **Làm gì:** gom các sản phẩm trước khi thanh toán.
- **Hoạt động:**
  - Mỗi dòng trong giỏ được xác định bởi **sản phẩm + size + màu**. Thêm trùng thì cộng dồn số lượng.
  - Khách có thể tăng, giảm số lượng (giảm về 0 thì món đó tự bị xóa), xóa từng món hoặc xóa hết.
  - Mã giảm giá giảm theo % hoặc theo số tiền.
  - **Phí ship:** miễn phí khi tạm tính ≥ 1.000.000đ, còn lại 45.000đ.
  - **Tổng tiền = tạm tính − giảm giá + phí ship**
- **Cần làm:**
  - Lưu giỏ vào localStorage khi khách chưa đăng nhập, gộp vào DB khi đăng nhập (dòng trùng lấy số lượng lớn hơn, để đăng nhập lại không làm giỏ tăng gấp đôi).
  - Tạo bảng `coupons` (loại giảm % hoặc số tiền, đơn tối thiểu, số lượt dùng, hạn dùng).
  - Không cho số lượng vượt quá tồn kho.

### 6. Thanh toán (3 bước)
- **Điều kiện:** khách phải đăng nhập mới đặt được hàng; giỏ vãng lai được giữ và gộp khi đăng nhập.
- **Bước 1, Giỏ hàng:** xem lại sản phẩm và áp mã giảm giá.
- **Bước 2, Thông tin giao hàng:** họ tên, số điện thoại, email, tỉnh/thành, địa chỉ, ghi chú. Bắt buộc nhập và kiểm tra định dạng số điện thoại, email.
- **Bước 3, Phương thức thanh toán:**
  - **COD:** đặt hàng xong thì đơn ở trạng thái "Chờ xác nhận".
  - **VietQR:** hiện mã QR có sẵn số tiền và nội dung là mã đơn. Admin xác nhận khi đã nhận tiền.
  - **Thẻ / Ví điện tử:** làm dạng mô phỏng (hoặc dùng môi trường thử của VNPay/MoMo nếu còn thời gian).
- **Khi bấm "Đặt hàng", server sẽ:**
  1. Tính lại giá và tổng tiền từ DB, không dùng con số gửi lên từ trình duyệt.
  2. Kiểm tra tồn kho từng biến thể (size, màu).
  3. Trong cùng một transaction: tạo đơn, tạo các dòng chi tiết đơn, trừ kho, trừ lượt dùng mã giảm giá.
  4. Trả về mã đơn `#ORD-xxxx`, xóa giỏ, hiện trang báo đặt hàng thành công.

### 7. Tài khoản thành viên
- **Đăng ký / đăng nhập:** đăng ký bằng email và mật khẩu. Mật khẩu được mã hóa bằng bcrypt trước khi lưu. Đăng nhập thành công thì server cấp JWT, lưu trong cookie.
- **Quên mật khẩu:** nhập email để nhận liên kết đặt lại mật khẩu, hiệu lực 30 phút và chỉ dùng một lần. Trang không cho biết email có tồn tại hay không.
- **Trang tài khoản gồm:**
  - Thông tin cá nhân, hạng thành viên, điểm tích lũy.
  - **Lịch sử đơn hàng** (chỉ đơn của chính khách đó) và trạng thái từng đơn. Khách được tự hủy đơn khi đơn còn "Chờ xác nhận".
  - **Danh sách yêu thích:** bấm trái tim để lưu hoặc bỏ lưu sản phẩm. Khách vãng lai lưu trong trình duyệt, gộp vào tài khoản khi đăng nhập.
  - **Số đo:** chiều cao, cân nặng, vòng ngực, eo, mông. Stylist AI dùng số đo này để gợi ý size.
- **Tích điểm:** mỗi 10.000đ của đơn đã hoàn thành được 1 điểm. Hạng thành viên tính theo tổng điểm: Tiêu chuẩn (< 300), Bạc (≥ 300), Vàng (≥ 1.000), VIP (≥ 2.000).
- **Đánh giá sản phẩm:** chỉ khách có đơn "Hoàn thành" chứa sản phẩm đó mới được chấm 1–5 sao và viết nhận xét.

### 8. Stylist AI (trợ lý tư vấn)
- **Làm gì:** tư vấn phối đồ, chọn size, chọn chất liệu, và gợi ý sản phẩm có thật trong shop.
- **Hoạt động:**
  1. Khách mở widget, gõ câu hỏi và có thể đính kèm ảnh của mình.
  2. Trình duyệt gửi câu hỏi, 8 tin nhắn gần nhất và ảnh lên `POST /api/stylist`.
  3. Server gửi cho Gemini kèm danh mục sản phẩm và yêu cầu trả về JSON gồm `reply`, `stylingNote` và `recommendedIds` (tối đa 3 sản phẩm).
  4. Widget hiển thị câu trả lời và thẻ sản phẩm gợi ý, mỗi thẻ có nút "Thêm vào giỏ".
- **Cần làm:**
  - Server tự lấy danh mục từ DB thay vì nhận từ trình duyệt.
  - Nếu khách đã đăng nhập thì gửi kèm số đo của họ.
  - Giới hạn số lần gọi (ví dụ 20 lần/giờ cho mỗi IP) và giới hạn ảnh tối đa 5MB.
  - Kiểm tra lại tên model Gemini đang dùng.

---

## B. PHÍA QUẢN TRỊ

### 9. Đăng nhập quản trị
- Đăng nhập bằng email và mật khẩu. Sai 5 lần thì khóa 15 phút.
- Tài khoản bị tắt (`active = false`) thì không đăng nhập được.
- Mỗi lần đăng nhập ghi lại thời điểm và IP.
- Trang khách hàng không có nút liên kết đến trang quản trị; admin vào bằng đường dẫn `/admin`.
- **Quyền theo vai trò** (`super_admin` vào được tất cả):

  | Trang / API | Vai trò được dùng |
  |---|---|
  | Dashboard, Cài đặt hồ sơ | mọi vai trò |
  | Sản phẩm, thêm sản phẩm | `inventory` |
  | Đơn hàng, mã giảm giá | `orders` |
  | Mời, khóa, xóa admin | chỉ `super_admin` |

### 10. Dashboard
- **Làm gì:** xem tình hình kinh doanh.
- **Hiển thị:**
  - Doanh thu, số đơn, giá trị trung bình mỗi đơn, theo ngày, tuần hoặc tháng.
  - Biểu đồ doanh thu.
  - Danh sách đơn mới nhất. Bấm vào một đơn để xem chi tiết và đổi trạng thái.
  - Top sản phẩm bán chạy.
  - Cảnh báo sắp hết hàng khi `stock < 20% maxStock`.
- **Hoạt động:** các số liệu được tính bằng truy vấn SQL trên đơn thật.

### 11. Quản lý sản phẩm
- **Danh sách:** tìm kiếm, lọc theo danh mục và trạng thái, chọn nhiều sản phẩm để xóa hoặc ẩn cùng lúc, bật/tắt hiển thị (`active`).
- **Thêm / sửa sản phẩm gồm:**
  - Tên, SKU (không được trùng), danh mục, bộ sưu tập, giá, giá gốc.
  - Chất liệu, mô tả.
  - Ảnh chính và bộ ảnh (upload lên server).
  - Size, màu kèm mã màu.
  - Tồn kho theo từng biến thể.
  - Nhãn (MỚI, BÁN CHẠY, GIỚI HẠN), có hỗ trợ may đo hay không.
- **Quy tắc:**
  - Sản phẩm đã có trong đơn hàng thì **không xóa hẳn**, chỉ ẩn (xóa mềm).
  - Chỉ quyền `super_admin` và `inventory` được thao tác.

### 12. Quản lý đơn hàng
- **Luồng trạng thái:**
  ```
  Chờ xác nhận ──► Đang giao hàng ──► Hoàn thành
        │                │
        └──────► Đã hủy ◄┘   (hủy đơn thì cộng lại tồn kho)
  ```
- Lọc đơn theo trạng thái, ngày, phương thức thanh toán. Xem chi tiết đơn và in hóa đơn.
- "Chờ xác nhận" có thể chuyển sang "Đang chuẩn bị" trước khi giao. Đơn "Hoàn thành" hoặc "Đã hủy" không đổi được nữa.
- Hủy đơn: cộng lại tồn kho và trả lại lượt dùng mã giảm giá. Hoàn thành: đánh dấu đã thanh toán và cộng điểm cho khách.
- **Mã giảm giá:** tạo mã (giảm % hoặc số tiền, đơn tối thiểu, giảm tối đa, số lượt, hạn dùng), bật/tắt, xóa. Mã đã dùng trong đơn thì chỉ bị tắt.
- Quyền được thao tác: `super_admin` và `orders`.

### 13. Cài đặt và quản lý quản trị viên
- **Hồ sơ cá nhân:** sửa tên, email, số điện thoại. Đổi mật khẩu phải nhập mật khẩu cũ.
- **Quản lý quản trị viên (chỉ `super_admin`):**
  - Mời admin mới, chọn quyền và chi nhánh. Người được mời tự đặt mật khẩu qua liên kết hiệu lực 3 ngày.
  - Tạm khóa hoặc mở lại tài khoản.
  - Xóa tài khoản. Không được xóa chủ sở hữu (`isOwner`).

---

## C. Luồng chính từ đầu đến cuối

```
Khách xem sản phẩm / hỏi Stylist AI
   → chọn size và màu → thêm vào giỏ → nhập mã giảm giá
   → nhập địa chỉ → chọn thanh toán → Đặt hàng
   → [Server] kiểm tra tồn kho, tính tiền, tạo đơn, trừ kho
   → Admin thấy đơn mới trên Dashboard → xác nhận → giao hàng → hoàn thành
   → Khách được cộng điểm, số liệu bán chạy và doanh thu tự cập nhật
```

---

## D. Lộ trình thực hiện (khoảng 10 tuần)

| Giai đoạn | Thời gian | Nội dung |
|---|---|---|
| 1. Cơ sở dữ liệu & API | Tuần 1–2 | Schema MySQL, script tạo bảng, nạp dữ liệu mẫu, REST API sản phẩm/đơn/coupon |
| 2. Xác thực & phân quyền | Tuần 3 | bcrypt, JWT trong cookie, middleware kiểm tra quyền, kiểm tra dữ liệu đầu vào |
| 3. Nối frontend với API | Tuần 4–5 | Bỏ mock data, `react-router`, trang chi tiết sản phẩm, lưu giỏ hàng |
| 4. Đặt hàng & thanh toán | Tuần 6 | Transaction tạo đơn, trừ kho, VietQR thật, luồng trạng thái đơn |
| 5. Hoàn thiện phần quản trị | Tuần 7 | Upload ảnh, trang quản lý đơn, quản lý coupon, dashboard số liệu thật |
| 6. Stylist AI | Tuần 8 | Danh mục lấy từ DB, gợi ý size theo số đo, rate limit |
| 7. Kiểm thử & triển khai | Tuần 9 | Vitest, Supertest, Playwright, bảo mật, triển khai online |
| 8. Báo cáo | Tuần 10 | ERD, use case, đặc tả API, README, kịch bản demo |
