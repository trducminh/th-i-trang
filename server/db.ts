import mysql from "mysql2/promise";

const DB_HOST = process.env.DB_HOST || "127.0.0.1";

/**
 * MySQL 8 (caching_sha2_password) cần khóa RSA của server khi không dùng TLS.
 * Chỉ cho phép tự lấy khóa khi MySQL chạy trên chính máy này (không qua mạng).
 */
export const isLoopbackHost = (host: string) =>
  ["127.0.0.1", "localhost", "::1"].includes(host);

export const pool = mysql.createPool({
  host: DB_HOST,
  allowPublicKeyRetrieval: isLoopbackHost(DB_HOST),
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "web_thoi_trang_ai",
  charset: "utf8mb4",
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
});

export async function checkDbConnection(): Promise<void> {
  try {
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();
    console.log(
      `[MySQL] Đã kết nối ${process.env.DB_USER || "root"}@${process.env.DB_HOST || "127.0.0.1"}:${process.env.DB_PORT || 3306}/${process.env.DB_NAME || "web_thoi_trang_ai"}`
    );
  } catch (err) {
    console.error(
      "[MySQL] Không kết nối được cơ sở dữ liệu. Kiểm tra DB_USER / DB_PASSWORD / DB_PORT / DB_NAME trong file .env.\n",
      (err as { code?: string })?.code || (err instanceof Error ? err.message : err)
    );
  }
}
