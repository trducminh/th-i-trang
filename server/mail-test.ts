import "dotenv/config";
import { mailConfigured, sendMail } from "./mail";

const to = process.argv[2] || process.env.SMTP_USER;
if (!mailConfigured() || !to) {
  console.error("Chưa điền đủ SMTP_HOST, SMTP_USER, SMTP_PASS trong file .env.");
  process.exit(1);
}
const ok = await sendMail(to, "Thư thử từ K&M Fashion", "Nếu bạn đọc được thư này, cấu hình gửi email đã đúng.");
console.log(ok ? `Đã gửi thư thử tới ${to}. Kiểm tra cả mục Spam.` : "Gửi thất bại, xem lỗi ở trên.");
process.exit(ok ? 0 : 1);
