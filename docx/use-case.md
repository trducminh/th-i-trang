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
  K([inventory])
  O([orders])
  T([stylist])
  subgraph admin[Trang quản trị]
    A1(Xem Dashboard, sửa hồ sơ)
    A2(Quản lý sản phẩm, tồn kho)
    A3(Quản lý đơn hàng)
    A4(Quản lý mã giảm giá)
    A5(Mời, khóa, xóa admin)
  end
  K --> A1 & A2
  O --> A1 & A3 & A4
  T --> A1
  S --> A1 & A2 & A3 & A4 & A5
```

## Đặc tả use case "Đặt hàng"

| Mục | Nội dung |
|---|---|
| Tác nhân | Thành viên |
| Điều kiện trước | Đã đăng nhập; giỏ hàng có ít nhất một sản phẩm |
| Luồng chính | 1. Khách xem lại giỏ, nhập mã giảm giá (nếu có), chọn phương thức thanh toán.<br>2. Khách nhập thông tin giao hàng.<br>3. Khách bấm "Hoàn tất đặt hàng".<br>4. Server tính lại giá từ DB, kiểm tra tồn kho và mã giảm giá.<br>5. Server tạo đơn, trừ kho, trừ lượt dùng mã trong một transaction.<br>6. Hệ thống hiện mã đơn và hướng dẫn thanh toán. |
| Luồng thay thế | 4a. Hết hàng hoặc không đủ số lượng: báo lỗi, không tạo đơn.<br>4b. Mã hết hạn, hết lượt hoặc chưa đủ đơn tối thiểu: báo lỗi, không tạo đơn.<br>6a. Thẻ / ví điện tử: mở cổng thanh toán mô phỏng. Nếu thất bại, đơn vẫn giữ và khách thử lại được trong 30 phút. |
| Điều kiện sau | Đơn ở trạng thái "Chờ xác nhận", tồn kho đã giảm, giỏ hàng trống |

## Đặc tả use case "Xử lý đơn hàng"

| Mục | Nội dung |
|---|---|
| Tác nhân | `orders`, `super_admin` |
| Luồng chính | Chờ xác nhận → (Đang chuẩn bị) → Đang giao hàng → Hoàn thành |
| Luồng thay thế | Hủy đơn khi chưa hoàn thành: cộng lại tồn kho, trả lại lượt dùng mã |
| Điều kiện sau | Đơn hoàn thành: đánh dấu đã thanh toán, cộng điểm và cập nhật hạng cho thành viên |
