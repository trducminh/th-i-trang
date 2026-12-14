import nodemailer from "nodemailer";

/** Gửi email qua SMTP_* trong .env. Chưa cấu hình thì ở môi trường dev nội dung được in ra log server. */
export const mailConfigured = () =>
  !!process.env.SMTP_HOST &&
  (!process.env.SMTP_USER || !!process.env.SMTP_PASS);

export async function sendMail(
  to: string,
  subject: string,
  text: string,
): Promise<boolean> {
  if (!mailConfigured()) {
    if (process.env.NODE_ENV === "production")
      console.error("[Mail] Chưa cấu hình đủ SMTP_*, không gửi được email.");
    else if (process.env.NODE_ENV !== "test")
      console.log(
        `[Mail] (chưa cấu hình SMTP)\nTới: ${to}\n${subject}\n${text}`,
      );
    return false;
  }
  const port = Number(process.env.SMTP_PORT) || 587;
  try {
    await nodemailer
      .createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: process.env.SMTP_USER
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
          : undefined,
      })
      .sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to,
        subject,
        text,
      });
    return true;
  } catch (err) {
    console.error(
      "[Mail] Gửi email thất bại:",
      err instanceof Error ? err.message : err,
    );
    return false;
  }
}

/** Địa chỉ web dùng trong email. Không lấy từ header Host vì người gọi có thể giả mạo. */
export const appUrl = () =>
  (/^https?:\/\//.test(process.env.APP_URL || "")
    ? process.env.APP_URL!
    : `http://localhost:${process.env.PORT || 3000}`
  ).replace(/\/+$/, "");
