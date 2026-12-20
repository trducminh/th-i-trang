# K&M Fashion: Sơ đồ use case

## Khách hàng

```mermaid
flowchart LR
  G([Khách vãng lai])
  M([Thành viên])
  M -. kế thừa .-> G
  subgraph shop[Cửa hàng]
    U1(Tìm, lọc, xem sản phẩm)
    U2(Quản lý giỏ hàng)
    U3(Đặt hàng)
    U4(Áp mã giảm giá)
    U5(Thanh toán)
    U6(Hỏi Stylist AI)
    U7(Đăng ký, đăng nhập, đặt lại mật khẩu)
    U8(Xem và hủy đơn của mình)
    U9(Lưu yêu thích, số đo)
    U10(Đánh giá sản phẩm)
  end
  G --> U1 & U2 & U6 & U7
  M --> U3 & U8 & U9 & U10
  U4 -. extend .-> U3
  U3 -. include .-> U5
```

## Quản trị

```mermaid
flowchart LR
  S([super_admin])
  O([orders: đơn hàng & kho])
  T([stylist])
  N([Nhân sự chưa có tài khoản])
  subgraph admin[Trang quản trị]
    A1(Xem Dashboard, sửa hồ sơ)
    A2(Quản lý sản phẩm, tồn kho)
    A3(Quản lý đơn hàng)
    A4(Quản lý mã giảm giá)
    A8(Xem sản phẩm, đơn hàng)
    A5(Mời, khóa, xóa admin)
    A6(Gửi yêu cầu cấp tài khoản)
    A7(Duyệt / từ chối yêu cầu)
  end
  N --> A6
  O --> A1 & A2 & A3 & A4
  T --> A1 & A8
  S --> A1 & A2 & A3 & A4 & A5 & A7
```

## Đặc tả use case "Đặt hàng"

| Mục | Nội dung |
|---|---|
| Tác nhân | Thành viên |
| Điều kiện trước | Đã đăng nhập; giỏ hàng có ít nhất một sản phẩm |
| Luồng chính | 1. Khách xem lại giỏ, nhập mã giảm giá (nếu có), chọn phương thức thanh toán.<br>2. Khách nhập thông tin giao hàng.<br>3. Khách bấm "Hoàn tất đặt hàng".<br>4. Server tính lại giá từ DB, kiểm tra tồn kho và mã giảm giá.<br>5. Server tạo đơn, trừ kho, trừ lượt dùng mã trong một transaction.<br>6. Hệ thống hiện mã đơn và hướng dẫn thanh toán. |
| Luồng thay thế | 4a. Hết hàng hoặc không đủ số lượng: báo lỗi, không tạo đơn.<br>4b. Mã hết hạn, hết lượt hoặc chưa đủ đơn tối thiểu: báo lỗi, không tạo đơn.<br>6a. Chưa có thanh toán thật: mọi phương thức (kể cả COD) được ghi "Đã thanh toán" ngay. |
| Điều kiện sau | Đơn ở trạng thái "Hoàn thành", đã thanh toán, khách được cộng điểm, tồn kho đã giảm, giỏ hàng trống |

## Đặc tả use case "Xử lý đơn hàng"

| Mục | Nội dung |
|---|---|
| Tác nhân | `orders`, `super_admin` |
| Luồng chính | Chờ xác nhận → (Đang chuẩn bị) → Đang giao hàng → Hoàn thành |
| Luồng thay thế | Hủy đơn khi chưa hoàn thành: cộng lại tồn kho, trả lại lượt dùng mã |
| Điều kiện sau | Đơn hoàn thành: đánh dấu đã thanh toán, cộng điểm và cập nhật hạng cho thành viên |
