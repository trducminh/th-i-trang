---
description: Phân chia agent cho việc dài hoặc rắc rối, tối đa 4 agent
---

# /agents - Phân chia agent

> *"Việc dài hoặc rối thì chia ra. Việc nhỏ thì tự làm."*

Kích hoạt: khi việc tốn nhiều thời gian hoặc rắc rối. Người dùng cho phép dùng agent theo quy tắc dưới đây.

---

## Khi nào dùng agent

Dùng khi có ít nhất 1 dấu hiệu:
1. Cần tìm kiếm rộng (> 3 lần Grep/Glob, nhiều thư mục).
2. Việc tách được thành các phần độc lập (vd: backend + frontend + test + docs).
3. Lỗi khó, chưa rõ nguyên nhân, cần điều tra nhiều hướng song song.
4. Việc kéo dài (đọc nhiều file, chạy test lâu) làm phình context chính.

Không dùng khi:
- Sửa 1-2 file, đã biết vị trí cần sửa.
- Câu hỏi trả lời được bằng 1-2 lần đọc file.
- Các bước phụ thuộc nhau chặt (bước sau cần kết quả bước trước) - tự làm tuần tự.

---

## Giới hạn

1. **Tối đa 4 agent cùng lúc.** Không vượt, kể cả khi việc rất lớn.
2. Bắt đầu với số agent ít nhất đủ dùng (thường 1-2). Chỉ tăng khi việc thật sự tách được.
3. Agent không được tạo thêm agent con.
4. Không giao cùng 1 file cho 2 agent sửa song song - tránh ghi đè.

---

## Chọn loại agent

| Việc | Loại agent |
|---|---|
| Tìm code, tìm file, quét rộng (chỉ đọc) | `Explore` |
| Lên kế hoạch, thiết kế chức năng lớn | `Plan` |
| Sửa code, chạy lệnh, việc nhiều bước | `general-purpose` |
| Việc cần toàn bộ ngữ cảnh hội thoại | `fork` |

---

## Cách chia việc

Chia theo ranh giới tự nhiên của dự án:
- **Backend**: `server/` (api.ts, auth.ts, migrate.ts, stylist.ts), `database/`.
- **Frontend**: `src/components/storefront/`, `src/components/admin/`, `src/context/`.
- **Kiểm thử**: `tests/api.test.ts` (`npm test`), `tests/e2e/` (`npm run test:e2e`).
- **Tài liệu**: `docx/` (plans.md, features.md, api.md, erd.md, use-case.md).

Lưu ý: `npm test` và `npm run test:e2e` không chạy song song - giao cho cùng 1 agent hoặc chạy tuần tự.

Ví dụ chức năng mới cỡ lớn (4 agent):
1. Agent 1 (`general-purpose`): API + schema + migrate.
2. Agent 2 (`general-purpose`): giao diện storefront/admin.
3. Agent 3 (`general-purpose`): viết test API + e2e (sau khi 1, 2 xong).
4. Agent 4 (`general-purpose`): cập nhật `docx/`.

Ví dụ lỗi khó (2-3 agent `Explore`): mỗi agent điều tra 1 giả thuyết, báo về vị trí + bằng chứng.

---

## Viết prompt cho agent

Agent bắt đầu không có ngữ cảnh. Prompt phải có:
1. **Mục tiêu**: làm gì, kết quả mong đợi.
2. **Phạm vi**: file/thư mục được đọc, được sửa. Nêu rõ file KHÔNG được động vào.
3. **Thông tin đã biết**: đường dẫn, tên hàm, lỗi đã thấy - tránh agent tìm lại.
4. **Định dạng báo cáo**: ngắn, dạng `file:line` + kết luận. Không dán nguyên file.
5. **Kiểm tra**: lệnh cần chạy trước khi báo xong (`npm run lint`, `npm test`...).

---

## Sau khi agent xong

1. Đọc báo cáo, kiểm tra lại các thay đổi chính (diff) - không tin mù.
2. Gộp kết quả, xử lý xung đột nếu có.
3. Chạy `npm run lint` và test liên quan 1 lần ở cuối.
4. Báo người dùng ngắn gọn: việc đã chia, kết quả, phần còn lỗi (nếu có).
5. Không bịa kết quả của agent chưa xong - nếu còn chạy thì nói đang chạy.
