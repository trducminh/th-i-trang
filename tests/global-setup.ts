import "dotenv/config";
import fs from "fs";
import path from "path";
import mysql from "mysql2/promise";
import { TEST_ADMIN_PASSWORD, TEST_CUSTOMER_PASSWORD } from "./credentials";

const TEST_DB = "web_thoi_trang_ai_test";

/** Tạo lại database kiểm thử từ file schema + dữ liệu mẫu trước mỗi lần chạy. */
export default async function setup() {
  const host = process.env.DB_HOST || "127.0.0.1";
  const conn = await mysql.createConnection({
    host,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    multipleStatements: true,
    allowPublicKeyRetrieval: ["127.0.0.1", "localhost", "::1"].includes(host),
    charset: "utf8mb4",
  });
  const read = (f: string) =>
    fs.readFileSync(path.resolve("database", f), "utf8").replace(/web_thoi_trang_ai/g, TEST_DB);
  await conn.query(`DROP DATABASE IF EXISTS ${TEST_DB}`);
  await conn.query(read("schema_web_thoi_trang_ai.sql"));
  await conn.query("SET @mk_quan_tri = ?, @mk_khach_hang = ?", [TEST_ADMIN_PASSWORD, TEST_CUSTOMER_PASSWORD]);
  await conn.query(read("du_lieu_web_thoi_trang_ai.sql"));
  await conn.end();
}
