# K&M Fashion

Website bán thời trang: React 19 + Vite + Tailwind 4 (giao diện), Express + MySQL (API), Gemini (Stylist AI).

## Cài đặt

1. Cài Node.js 20+ và MySQL 8.
2. Tạo database: mở MySQL Workbench, chạy lần lượt
   - `database/schema_web_thoi_trang_ai.sql`
   - `database/du_lieu_web_thoi_trang_ai.sql` (đặt mật khẩu trước, xem [Tài khoản mẫu](#tài-khoản-mẫu))
3. Cài thư viện:
   ```bash
   npm install --legacy-peer-deps
   ```
4. Sao chép `.env.example` thành `.env`, điền `DB_*`, `JWT_SECRET`, `GEMINI_API_KEY`.
5. Chạy:
   ```bash
   npm run dev
   ```
   Mở http://localhost:3000. Server tự thêm các cột mới vào database cũ khi khởi động.

## Lệnh

| Lệnh | Việc làm |
|---|---|
| `npm run dev` | Chạy server + Vite (cổng 3000) |
| `npm test` | Kiểm thử API (Vitest + Supertest) trên database riêng `web_thoi_trang_ai_test` |
| `npm run test:e2e` | Kiểm thử giao diện (Playwright, cần Google Chrome), cùng database kiểm thử. Không chạy song song với `npm test` |
| `npm run mail:test -- email@nhan.com` | Gửi thử một email bằng `SMTP_*` trong `.env` (bỏ trống địa chỉ thì gửi về `SMTP_USER`) |
| `npm run gemini:test` | Hỏi thử Stylist AI một câu bằng `GEMINI_API_KEY`, `GEMINI_MODEL` trong `.env` |
| `npm run lint` | Kiểm tra kiểu TypeScript |
| `npm run build` | Build production vào `dist/` |
| `npm start` | Chạy server; đặt `NODE_ENV=production` để dùng bản trong `dist/` |

`npm test` tự xóa và tạo lại `web_thoi_trang_ai_test` từ 2 file SQL, không đụng database chính.

## Chạy production

1. Đặt biến môi trường: `NODE_ENV=production`, `JWT_SECRET` (bắt buộc, chuỗi ngẫu nhiên dài), `APP_URL` (địa chỉ web thật, dùng trong email), `DB_*`, `SMTP_*`.
2. `npm install --legacy-peer-deps`, `npm run build`, rồi `npm start`.
3. Phải có HTTPS, vì cookie đăng nhập chỉ gửi qua HTTPS ở chế độ production.
4. Thư mục `uploads/` chứa ảnh tải lên, cần được giữ lại giữa các lần triển khai.
5. Đổi mật khẩu các tài khoản demo. Chưa có cổng thanh toán thật: đơn VietQR / thẻ / ví được ghi "Đã thanh toán" ngay khi đặt.

## Tài khoản mẫu

Mật khẩu không lưu trong mã nguồn. Trước khi chạy file dữ liệu mẫu, đặt mật khẩu trong cùng cửa sổ query:

```sql
SET @mk_quan_tri = '<mật khẩu tự chọn>', @mk_khach_hang = '<mật khẩu tự chọn>';
```

Bỏ qua bước này thì tài khoản mẫu nhận mật khẩu ngẫu nhiên, không đăng nhập được. Mật khẩu nạp vào dạng SHA-256; lần đăng nhập đầu tiên server tự đổi sang bcrypt.

## Cấu trúc

- `server.ts`: khởi động Express + Vite.
- `server/app.ts`: tạo ứng dụng Express (helmet, upload, API).
- `server/api.ts`: REST API sản phẩm, đơn hàng, coupon, khách hàng, quản trị, thống kê.
- `server/auth.ts`: bcrypt, JWT cookie, phân quyền, khóa đăng nhập, rate limit.
- `server/mail.ts`: gửi email (đặt lại mật khẩu, mời admin).
- `server/stylist.ts`: Stylist AI (Gemini).
- `server/migrate.ts`: thêm cột mới vào database đã có.
- `src/`: giao diện React. `src/context/StoreContext.tsx` giữ state chung.
- `tests/`: kiểm thử.
- `docx/`: mô tả chức năng (`plans.md`), tiến độ (`features.md`), ERD (`erd.md`), use case (`use-case.md`), API (`api.md`).
