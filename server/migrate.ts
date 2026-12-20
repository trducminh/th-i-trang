import type { RowDataPacket } from "mysql2/promise";
import { pool } from "./db";

/** Thêm các cột mới vào database đã tạo từ schema cũ (chạy an toàn nhiều lần). */
const COLUMNS: Array<[table: string, column: string, definition: string]> = [
  ["tai_khoan_quan_tri", "so_dien_thoai", "VARCHAR(20) NULL"],
  ["tai_khoan_quan_tri", "lan_dang_nhap_cuoi", "DATETIME NULL"],
  ["tai_khoan_quan_tri", "ip_dang_nhap_cuoi", "VARCHAR(45) NULL"],
  ["ho_so_phong_cach", "chieu_cao", "INT NULL"],
  ["ho_so_phong_cach", "can_nang", "INT NULL"],
  ["ho_so_phong_cach", "vong_nguc", "INT NULL"],
  ["ho_so_phong_cach", "vong_eo", "INT NULL"],
  ["ho_so_phong_cach", "vong_mong", "INT NULL"],
  ["tai_khoan_quan_tri", "chi_nhanh", "VARCHAR(100) NULL"],
  ["ma_giam_gia", "loai_giam", "ENUM('phan_tram', 'so_tien') NOT NULL DEFAULT 'phan_tram'"],
  ["chi_tiet_gio_hang", "ma_bo_phoi", "VARCHAR(50) NOT NULL DEFAULT ''"],
  ["yeu_cau_quan_tri", "so_dien_thoai", "VARCHAR(20) NULL"],
];

let done: Promise<void> | null = null;

export function ensureSchema() {
  done ??= (async () => {
    await pool.query(
      `CREATE TABLE IF NOT EXISTS bo_suu_tap (
        ma_bo_suu_tap INT AUTO_INCREMENT PRIMARY KEY,
        ten_bo_suu_tap VARCHAR(100) NOT NULL UNIQUE,
        nhan_mua VARCHAR(100),
        ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
    );
    await pool.query(
      `CREATE TABLE IF NOT EXISTS yeu_cau_quan_tri (
        ma_yeu_cau INT AUTO_INCREMENT PRIMARY KEY,
        ho_ten VARCHAR(100) NOT NULL,
        email VARCHAR(150) NOT NULL,
        mat_khau VARCHAR(255) NOT NULL,
        vai_tro VARCHAR(100) NOT NULL,
        trang_thai ENUM('cho_duyet', 'da_duyet', 'tu_choi') NOT NULL DEFAULT 'cho_duyet',
        ly_do_tu_choi VARCHAR(255) NULL,
        ma_quan_tri_xu_ly VARCHAR(50) NULL,
        ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        ngay_xu_ly DATETIME NULL,
        INDEX idx_yeucau_email_trangthai (email, trang_thai)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
    );
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT TABLE_NAME AS t, COLUMN_NAME AS c FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE()"
    );
    const have = new Set(rows.map((r) => `${r.t}.${r.c}`));
    for (const [table, column, def] of COLUMNS) {
      if (!have.has(`${table}.${column}`)) {
        await pool.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${def}`);
      }
    }
    // Giỏ hàng: cùng biến thể mua lẻ và mua theo bộ là 2 dòng khác nhau
    const [idx] = await pool.query<RowDataPacket[]>("SHOW INDEX FROM chi_tiet_gio_hang");
    const names = new Set(idx.map((i) => i.Key_name));
    if (!names.has("uq_giohang_bienthe_bo")) {
      await pool.query("ALTER TABLE chi_tiet_gio_hang ADD UNIQUE KEY uq_giohang_bienthe_bo (ma_gio_hang, ma_bien_the, ma_bo_phoi)");
    }
    if (names.has("uq_giohang_bienthe")) {
      await pool.query("ALTER TABLE chi_tiet_gio_hang DROP INDEX uq_giohang_bienthe");
    }
    // Vai trò kho đã gộp vào nhân viên đơn hàng
    await pool.query("UPDATE tai_khoan_quan_tri SET vai_tro = 'Nhan vien don hang' WHERE vai_tro = 'Quan ly kho'");
    await pool.query("UPDATE yeu_cau_quan_tri SET vai_tro = 'Nhan vien don hang' WHERE vai_tro = 'Quan ly kho'");
  })().catch((err) => {
    done = null;
    throw err;
  });
  return done;
}
