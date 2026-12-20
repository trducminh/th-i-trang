# K&M Fashion: Kế hoạch & Mô tả chức năng

> Tài liệu mô tả **mỗi chức năng làm gì** và **hoạt động như thế nào**.
> Trạng thái hoàn thành của từng chức năng: xem [features.md](features.md).

---

## Người dùng hệ thống

| Vai trò | Được làm gì |
|---|---|
| **Khách vãng lai** | Xem sản phẩm, thêm vào giỏ, dùng Stylist AI |
| **Thành viên** | Như khách vãng lai, thêm: đặt hàng, lưu sản phẩm yêu thích, xem lịch sử đơn, lưu số đo, tích điểm |
| **Quản trị viên** | Quản lý sản phẩm, đơn hàng, tài khoản. Chia 3 quyền: `super_admin`, `orders` (đơn hàng & kho), `stylist` (tư vấn viên, chỉ xem sản phẩm và đơn hàng) |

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
- **Bán chạy:** có 2 tab là Nữ và Phụ kiện.
  - **Điều kiện vào danh sách** (thỏa 1 trong 2):
    1. Quản trị viên bật cờ "Bán chạy" (`isBestseller`) khi thêm/sửa sản phẩm.
    2. Đã bán ít nhất 1 chiếc trong **30 ngày gần nhất**. Không có ngưỡng tối thiểu: sản phẩm bán nhiều nhất đứng đầu.
  - **Cách tính số đã bán 30 ngày (`soldLast30Days`):** cộng số lượng trong các đơn có trạng thái **"Hoàn thành"** và ngày đặt (`ngay_dat`) nằm trong 30 ngày tính đến hiện tại. Đơn chờ xử lý, đang giao hoặc đã hủy không tính.
  - **Khoảng thời gian:** cửa sổ trượt **30 ngày gần nhất**, tự cập nhật mỗi lần tải trang. Số "Đã bán" ở trang chi tiết sản phẩm (`soldCount`) vẫn là tổng cộng dồn từ khi mở bán.
  - **Khi 30 ngày gần nhất không có đơn** (tính riêng từng tab):
    1. Xếp hạng theo số đã bán của **30 ngày trước đó** (ngày 31-60, `soldPrev30Days`), ghi chú rõ trên trang.
    2. Nếu cả 2 khoảng đều không có đơn: chỉ hiện sản phẩm được bật cờ thủ công.
  - **Xếp hạng:** mặc định theo số đã bán trong 30 ngày giảm dần; khách có thể đổi sang điểm đánh giá hoặc giá tăng dần. 3 sản phẩm đầu hiển thị trên bục Top 3.
- **Bộ sưu tập:** lọc theo mùa (SS25, FW24, Capsule, Evening). Mỗi bộ trang phục phối sẵn (look) có ảnh với các điểm bấm trên từng món đồ.
  - **"Mua trọn bộ":** thêm tất cả món trong look vào giỏ, **mỗi món giảm 10%**. (Đã gỡ giao diện vì bộ phối cố định, admin không thêm được.)
- **Cần làm:** tính `soldCount` từ các đơn đã hoàn thành. Cho phép khách chọn size thay vì gán cố định size M.

### 5. Giỏ hàng
- **Làm gì:** gom các sản phẩm trước khi thanh toán.
- **Hoạt động:**
  - Mỗi dòng trong giỏ được xác định bởi **sản phẩm + size + màu**. Thêm trùng thì cộng dồn số lượng.
  - Khách có thể tăng, giảm số lượng (giảm về 0 thì món đó tự bị xóa), xóa từng món hoặc xóa hết.
  - Mã giảm giá giảm theo % hoặc theo số tiền.
  - **Tự áp mã tốt nhất:** giỏ hàng tự chọn mã còn hiệu lực giảm nhiều tiền nhất cho tạm tính hiện tại, và chọn lại khi giỏ thay đổi. Khách nhập mã khác thì dùng mã đó (nếu mã không còn đủ điều kiện thì quay về mã tốt nhất). Khách gỡ mã thì không tự áp nữa, cho đến khi đặt đơn xong.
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
  - **COD:** trả tiền khi nhận hàng.
  - Chưa có thanh toán thật: đặt hàng xong đơn **Hoàn thành ngay**, mọi phương thức (kể cả COD) ghi "Đã thanh toán", cộng điểm tích lũy và tính vào số đã bán. Trạng thái "Chờ xác nhận" chỉ còn ở đơn cũ trong dữ liệu mẫu.
  - **VietQR:** hiện mã QR có sẵn số tiền và nội dung là mã đơn.
  - **Thẻ / Ví điện tử:** chưa tích hợp cổng thật (VNPay/MoMo nếu còn thời gian).
  - Chưa có thanh toán thật nên VietQR, thẻ, ví được ghi "Đã thanh toán" ngay khi đặt, không chờ xác nhận.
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
- **Là gì:** trợ lý chat tên "K&M Atelier Stylist", chạy bằng Google Gemini (thư viện `@google/genai`). Code ở `server/stylist.ts`.
- **Làm gì:**
  - Tư vấn phối đồ theo dịp (đi làm, tiệc, du lịch...), theo màu da và vóc dáng.
  - Gợi ý size (XS - XL). Nếu khách đã đăng nhập và lưu số đo thì gợi ý size cụ thể theo số đo.
  - Tư vấn chất liệu (linen, lụa, wool...).
  - Phân tích ảnh khách gửi: phong cách, dáng người, tông màu, rồi gợi ý cách phối.
  - Gợi ý tối đa 3 sản phẩm có thật trong shop, kèm nút "Thêm vào giỏ".
- **Ai dùng được:** mọi khách, kể cả khách vãng lai. Thành viên được thêm tư vấn size theo số đo đã lưu.
- **Luồng xử lý:**
  1. Khách mở widget chat, gõ câu hỏi và/hoặc đính kèm 1 ảnh (PNG, JPEG, WEBP, HEIC, tối đa 5MB).
  2. Trình duyệt gửi `POST /api/stylist` gồm: câu hỏi (tối đa 2.000 ký tự), ảnh dạng base64 và lịch sử chat.
  3. Server kiểm tra đầu vào: phải có câu hỏi hoặc ảnh; sai định dạng ảnh trả 400; ảnh quá 5MB trả 413.
  4. Server tự lấy danh mục sản phẩm từ DB. Mỗi sản phẩm gồm: mã, tên, danh mục, SKU, giá, chất liệu, các size còn hàng, các màu. Trình duyệt không gửi danh mục nên khách không sửa được.
  5. Nếu khách đã đăng nhập, server đọc thêm số đo (chiều cao, cân nặng, ngực, eo, mông) từ hồ sơ.
  6. Server ghép "chỉ dẫn hệ thống" (system instruction) cho Gemini gồm: vai trò stylist, giọng văn (tiếng Việt, xưng "tôi", gọi "quý khách"), quy tắc chỉ gợi ý sản phẩm trong danh mục, số đo của khách và toàn bộ danh mục.
  7. Server gửi Gemini: chỉ dẫn hệ thống + 8 tin nhắn gần nhất + câu hỏi và ảnh hiện tại. Yêu cầu Gemini trả JSON đúng khuôn:
     - `reply`: câu trả lời tư vấn.
     - `stylingNote`: một lời khuyên ngắn (1 câu).
     - `recommendedIds`: tối đa 3 mã sản phẩm (ví dụ `P01`).
  8. Server kiểm tra lại kết quả: bỏ các mã sản phẩm không có trong danh mục (chống AI bịa sản phẩm), cắt còn 3 mã. Nếu Gemini trả về không phải JSON thì dùng nguyên văn làm câu trả lời.
  9. Widget hiển thị câu trả lời, lời khuyên và thẻ sản phẩm gợi ý.
- **Giới hạn và bảo vệ:**
  - Tối đa 20 lần hỏi/giờ cho mỗi IP (đổi bằng `STYLIST_RATE_LIMIT`). Vượt thì báo lỗi 429.
  - Khóa `GEMINI_API_KEY` chỉ nằm ở server, không lộ ra trình duyệt. Thiếu khóa thì báo lỗi 500.
  - Model đặt bằng `GEMINI_MODEL`, mặc định `gemini-3.5-flash-lite`. Thử kết nối bằng `npm run gemini:test`.
  - Lịch sử chat chỉ gửi 8 tin gần nhất, mỗi tin tối đa 2.000 ký tự, để giảm chi phí.
  - Bộ đếm 20 lần/giờ lưu trong RAM server: khởi động lại server là bộ đếm về 0.
  - AI không nhận may đo riêng và không đặt hàng thay khách.

#### 8.1. Dữ liệu khách nhập được lưu ở đâu, bao lâu

| Dữ liệu | Lưu ở đâu | Lưu bao lâu | Bị xóa khi |
|---|---|---|---|
| Tin nhắn chat (khách và AI) | Chỉ trong bộ nhớ trình duyệt (state React của `StylistAIWidget`). **Không** lưu localStorage, **không** lưu DB | Đến khi tải lại trang | Bấm F5, đóng tab, hoặc bấm nút làm mới (biểu tượng mũi tên vòng) ở đầu khung chat |
| Ảnh khách đính kèm | Trình duyệt giữ ảnh (base64) để hiện xem trước trong khung chat. Server nhận ảnh rồi chuyển thẳng cho Gemini, **không** ghi ra ổ đĩa hay DB | Như tin nhắn chat | Như tin nhắn chat |
| Câu hỏi, ảnh trên server | Chỉ nằm trong RAM trong lúc xử lý 1 yêu cầu | Vài giây, đến khi trả kết quả | Tự mất sau mỗi yêu cầu. Server không ghi log nội dung chat; chỉ ghi lỗi kỹ thuật khi gọi Gemini thất bại |
| Số đo của thành viên | Bảng hồ sơ khách trong DB (do khách tự nhập ở trang Tài khoản, không phải từ chat) | Đến khi khách sửa hoặc xóa | AI chỉ đọc mỗi lần hỏi, không ghi |
| Dữ liệu gửi sang Google Gemini | Máy chủ Google | Theo điều khoản Gemini API của Google, không do shop kiểm soát. Gói miễn phí: Google có thể dùng dữ liệu để cải thiện sản phẩm. Gói trả phí: Google không dùng để huấn luyện | Theo chính sách Google |

Những điểm cần biết:
- **Vẫn giữ chat khi:** đóng/mở lại khung chat, chuyển sang trang khác trong shop (trang dùng `react-router`, không tải lại).
- **Đăng xuất không tự xóa chat.** Chat cũ vẫn hiện đến khi tải lại trang hoặc bấm nút làm mới. Máy dùng chung nên bấm nút làm mới trước khi rời đi.
- **AI chỉ "nhớ" 8 tin gần nhất** (khoảng 4 lượt hỏi - đáp). Tin cũ hơn vẫn hiện trên màn hình nhưng AI không đọc nữa.
- **AI chỉ thấy ảnh ở đúng lượt gửi ảnh.** Lịch sử gửi lên chỉ có chữ. Lượt sau muốn hỏi tiếp về ảnh thì phải gửi lại ảnh.
- **Không xem lại được chat cũ.** Khách và quản trị đều không có trang lịch sử chat.
- **Dữ liệu gửi cho Gemini mỗi lần hỏi:** câu hỏi, ảnh (nếu có), 8 tin gần nhất, danh mục sản phẩm đang bán. Nếu đã đăng nhập thì thêm **họ tên và số đo** của khách. Không gửi email, số điện thoại, địa chỉ hay đơn hàng.
- **Danh mục gửi cho AI** chỉ gồm sản phẩm đang kinh doanh, đọc mới từ DB mỗi lần hỏi. Shop đổi giá hay hết hàng thì lượt hỏi sau AI thấy ngay. Size hết hàng ghi là "hết hàng".
- Bảng `phien_chat_ai` và `tin_nhan_chat_ai` đã có trong schema và có dữ liệu mẫu, nhưng code **chưa dùng**. Muốn lưu lịch sử chat thì phải làm thêm.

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
  | Sản phẩm, đơn hàng (chỉ xem) | `orders`, `stylist` |
  | Thêm / sửa / xóa sản phẩm, đổi trạng thái đơn, mã giảm giá | `orders` |
  | Xem danh sách nhân sự, mời, khóa, xóa admin; duyệt yêu cầu cấp tài khoản | chỉ `super_admin` |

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
  - SKU do server tự tạo khi lưu, form không hiện ô SKU: tiền tố danh mục + số thứ tự 4 chữ số (`AB` áo/blazer, `QT` quần, `VD` váy đầm, `TS` trang sức, `KM` kính, `TX` túi, `PK` phụ kiện). Danh mục mới lấy chữ cái đầu của tên, vd "Giày Da Nam" -> `GDN`.
  - Thêm danh mục mới (chọn nhóm Thời trang hoặc Phụ kiện) và bộ sưu tập mới (tên + mùa) ngay trong form. Danh mục mới hiện ở bộ lọc trang sản phẩm; bộ sưu tập mới hiện ở trang Bộ sưu tập.
  - Ô Thông tin chung (tên, thương hiệu, chất liệu, mô tả) để trống khi mở form.
  - Chất liệu, mô tả.
  - Ảnh chính và bộ ảnh (upload lên server).
  - Size, màu kèm mã màu.
  - Tồn kho theo từng biến thể.
  - Nhãn (MỚI, BÁN CHẠY, GIỚI HẠN), có hỗ trợ may đo hay không.
- **Thêm nhiều sản phẩm (nhập CSV):**
  - Nút "Thêm nhiều" ở trang thêm sản phẩm mở màn hình nhập hàng loạt.
  - Chỉ chọn file CSV. Dữ liệu thử: `public/mau/mau-nhap-san-pham-hop-le.csv` (10 sản phẩm) và `mau-nhap-san-pham-co-loi.csv`. Cột: `sku, name, category, brand, price, originalPrice, sizes, colors, stock, image, material, description, isNew, active`. Chỉ nhập ảnh chính; ảnh phụ thêm sau ở form sửa. Bắt buộc: `name`, `category` (mã hoặc tên danh mục), `price`, `image` (URL).
  - Nhiều giá trị ngăn bằng `|`: `S|M|L`, màu `Đen|Trắng` (chỉ ghi tên màu). `stock` ghi tồn kho từng biến thể dạng `size/màu:số` (`S/Đen:6|S/Trắng:4|M/Đen:10`); sản phẩm không có size thì dùng `Standard/Đen:5`. Biến thể không ghi thì tồn kho bằng 0; size hoặc màu không có trong cột `sizes` / `colors` thì báo lỗi. `originalPrice` lớn hơn `price` thì tự tính nhãn giảm giá.
  - Nhận file `.csv` (UTF-8, phân cách `,` `;` hoặc tab). File Excel cần lưu thành CSV UTF-8.
  - Bảng xem trước sửa trực tiếp được, dòng lỗi tô đỏ kèm lý do. Chỉ bấm nhập được khi mọi dòng hợp lệ.
  - Server kiểm tra lại toàn bộ (thiếu trường, danh mục không có, SKU trùng trong file hoặc đã có trong DB) và ghi trong một transaction: một dòng lỗi thì không ghi dòng nào. Tối đa 200 dòng mỗi lần.
- **Quy tắc:**
  - Sản phẩm đã có trong đơn hàng thì **không xóa hẳn**, chỉ ẩn (xóa mềm).
  - Chỉ quyền `super_admin` và `orders` được thao tác; `stylist` chỉ xem.

### 12. Quản lý đơn hàng
- **Luồng trạng thái:**
  ```
  Chờ xác nhận ──► Đang giao hàng ──► Hoàn thành
        │                │
        └──────► Đã hủy ◄┘   (hủy đơn thì cộng lại tồn kho)
  ```
- Lọc đơn theo trạng thái, ngày, phương thức thanh toán. Xem chi tiết đơn và in hóa đơn.
- Đơn mới đặt hoàn thành ngay (chưa có thanh toán thật); luồng dưới đây áp dụng cho đơn cũ còn "Chờ xác nhận".
- "Chờ xác nhận" có thể chuyển sang "Đang chuẩn bị" trước khi giao. Đơn "Hoàn thành" hoặc "Đã hủy" không đổi được nữa.
- Hủy đơn: cộng lại tồn kho và trả lại lượt dùng mã giảm giá. Hoàn thành: đánh dấu đã thanh toán và cộng điểm cho khách.
- **Mã giảm giá:** tạo mã (giảm % hoặc số tiền, đơn tối thiểu, giảm tối đa, số lượt, hạn dùng), bật/tắt, xóa. Mã đã dùng trong đơn thì chỉ bị tắt.
- Quyền được thao tác: `super_admin` và `orders`.

### 13. Cài đặt và quản lý quản trị viên
- **Hồ sơ cá nhân:** sửa tên, email, số điện thoại. Đổi mật khẩu phải nhập mật khẩu cũ.
- **Quản lý quản trị viên (chỉ `super_admin`):**
  - Mời admin mới, chọn quyền và chi nhánh. Người được mời tự đặt mật khẩu qua liên kết hiệu lực 3 ngày.
  - Duyệt yêu cầu cấp tài khoản:
    1. Nhân sự mở tab "Yêu cầu cấp tài khoản" ở trang đăng nhập admin. Họ nhập họ tên, email, vai trò (đơn hàng & kho, tư vấn viên) và mật khẩu. Không xin được quyền Super Admin.
    2. Server lưu yêu cầu vào bảng `yeu_cau_quan_tri`, trạng thái "chờ duyệt". Mật khẩu được băm bcrypt. Email đã là admin hoặc đã có yêu cầu đang chờ thì bị từ chối. Mỗi IP gửi tối đa 5 yêu cầu/giờ.
    3. Super Admin xem danh sách ở Cài đặt > Nhân sự, ô "Chờ xét duyệt bổ sung".
    4. Duyệt: tạo tài khoản với vai trò và mật khẩu đã đề xuất, gửi email báo đã duyệt kèm liên kết đăng nhập. Từ chối: ghi lý do (nếu có), gửi email báo từ chối.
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
