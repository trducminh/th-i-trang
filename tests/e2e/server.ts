/** Server cho kiểm thử giao diện: tạo lại database kiểm thử rồi chạy ứng dụng trên cổng riêng. */
process.env.DB_NAME = "web_thoi_trang_ai_test";
process.env.PORT = "3100";
process.env.JWT_SECRET = "test-secret";
process.env.SMTP_HOST = "";
process.env.DISABLE_HMR = "true";

const { default: setup } = await import("../global-setup");
await setup();
await import("../../server");
