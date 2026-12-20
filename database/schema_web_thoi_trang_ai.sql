-- =====================================================
-- SCHEMA DATABASE web_thoi_trang_ai (K&M Fashion)
-- Chạy file này trước, sau đó chạy du_lieu_web_thoi_trang_ai.sql
-- =====================================================

CREATE DATABASE IF NOT EXISTS web_thoi_trang_ai
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE web_thoi_trang_ai;

-- 1. BANG TAI KHOAN QUAN TRI
CREATE TABLE IF NOT EXISTS tai_khoan_quan_tri (
  ma_quan_tri VARCHAR(50) PRIMARY KEY,
  ho_ten VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  mat_khau VARCHAR(255) NOT NULL,
  vai_tro VARCHAR(100) NOT NULL DEFAULT 'Tu van vien',
  anh_dai_dien TEXT,
  so_dien_thoai VARCHAR(20) NULL,
  lan_dang_nhap_cuoi DATETIME NULL,
  ip_dang_nhap_cuoi VARCHAR(45) NULL,
  chi_nhanh VARCHAR(100) NULL,
  trang_thai_hoat_dong BOOLEAN DEFAULT TRUE,
  ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 1b. BANG YEU CAU CAP TAI KHOAN QUAN TRI (cho Super Admin duyet)
CREATE TABLE IF NOT EXISTS yeu_cau_quan_tri (
  ma_yeu_cau INT AUTO_INCREMENT PRIMARY KEY,
  ho_ten VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  so_dien_thoai VARCHAR(20) NULL,
  mat_khau VARCHAR(255) NOT NULL,
  vai_tro VARCHAR(100) NOT NULL,
  trang_thai ENUM('cho_duyet', 'da_duyet', 'tu_choi') NOT NULL DEFAULT 'cho_duyet',
  ly_do_tu_choi VARCHAR(255) NULL,
  ma_quan_tri_xu_ly VARCHAR(50) NULL,
  ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  ngay_xu_ly DATETIME NULL,
  INDEX idx_yeucau_email_trangthai (email, trang_thai)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. BANG KHACH HANG
CREATE TABLE IF NOT EXISTS khach_hang (
  ma_khach_hang VARCHAR(50) PRIMARY KEY,
  ho_ten VARCHAR(120) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  so_dien_thoai VARCHAR(20) UNIQUE,
  mat_khau VARCHAR(255),
  phuong_thuc_dang_nhap ENUM('Tai khoan', 'Google', 'Apple') DEFAULT 'Tai khoan',
  anh_dai_dien TEXT,
  hang_thanh_vien ENUM('Tieu chuan', 'Bac', 'Vang', 'VIP') DEFAULT 'Tieu chuan',
  diem_tich_luy INT DEFAULT 0,
  trang_thai_hoat_dong BOOLEAN DEFAULT TRUE,
  ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  ngay_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. BANG DIA CHI KHACH HANG
CREATE TABLE IF NOT EXISTS dia_chi_khach_hang (
  ma_dia_chi INT AUTO_INCREMENT PRIMARY KEY,
  ma_khach_hang VARCHAR(50) NOT NULL,
  ten_nguoi_nhan VARCHAR(120) NOT NULL,
  so_dien_thoai VARCHAR(20) NOT NULL,
  tinh_thanh VARCHAR(100) NOT NULL,
  quan_huyen VARCHAR(100) NOT NULL,
  phuong_xa VARCHAR(100) NOT NULL,
  dia_chi_chi_tiet TEXT NOT NULL,
  la_dia_chi_mac_dinh BOOLEAN DEFAULT FALSE,
  ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  ngay_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_diachi_khachhang FOREIGN KEY (ma_khach_hang)
    REFERENCES khach_hang(ma_khach_hang) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. BANG HO SO PHONG CACH KHACH HANG
CREATE TABLE IF NOT EXISTS ho_so_phong_cach (
  ma_ho_so INT AUTO_INCREMENT PRIMARY KEY,
  ma_khach_hang VARCHAR(50) UNIQUE NOT NULL,
  phong_cach_yeu_thich VARCHAR(255),
  mau_sac_yeu_thich VARCHAR(255),
  kich_co_thuong_mac VARCHAR(20) NULL,
  muc_dich_su_dung VARCHAR(255),
  ngan_sach_du_kien VARCHAR(100),
  ghi_chu TEXT,
  chieu_cao INT NULL,
  can_nang INT NULL,
  vong_nguc INT NULL,
  vong_eo INT NULL,
  vong_mong INT NULL,
  ngay_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_hosophongcach_khachhang FOREIGN KEY (ma_khach_hang)
    REFERENCES khach_hang(ma_khach_hang) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. BANG DANH MUC
CREATE TABLE IF NOT EXISTS danh_muc (
  ma_danh_muc INT AUTO_INCREMENT PRIMARY KEY,
  ma_danh_muc_cha INT NULL,
  ten_danh_muc VARCHAR(100) NOT NULL,
  mo_ta TEXT,
  thu_tu_hien_thi INT DEFAULT 0,
  trang_thai_hoat_dong BOOLEAN DEFAULT TRUE,
  CONSTRAINT fk_danhmuc_cha FOREIGN KEY (ma_danh_muc_cha)
    REFERENCES danh_muc(ma_danh_muc) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5b. BANG THUONG HIEU
CREATE TABLE IF NOT EXISTS thuong_hieu (
  ma_thuong_hieu INT AUTO_INCREMENT PRIMARY KEY,
  ten_thuong_hieu VARCHAR(150) NOT NULL UNIQUE,
  logo TEXT,
  mo_ta TEXT,
  quoc_gia VARCHAR(100),
  trang_thai_hoat_dong BOOLEAN DEFAULT TRUE,
  ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5c. BANG BO SUU TAP (do admin them; 4 bo suu tap goc nam trong server/content.ts)
CREATE TABLE IF NOT EXISTS bo_suu_tap (
  ma_bo_suu_tap INT AUTO_INCREMENT PRIMARY KEY,
  ten_bo_suu_tap VARCHAR(100) NOT NULL UNIQUE,
  nhan_mua VARCHAR(100),
  ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. BANG SAN PHAM
CREATE TABLE IF NOT EXISTS san_pham (
  ma_san_pham INT AUTO_INCREMENT PRIMARY KEY,
  ma_sku VARCHAR(50) UNIQUE NOT NULL,
  ten_san_pham VARCHAR(255) NOT NULL,
  ma_danh_muc INT NOT NULL,
  ma_thuong_hieu INT NULL,
  gia_ban INT NOT NULL,
  gia_goc INT,
  anh_chinh TEXT NOT NULL,
  bo_suu_tap_anh JSON,
  da_ban INT DEFAULT 0,
  nhan_san_pham VARCHAR(50),
  san_pham_moi BOOLEAN DEFAULT FALSE,
  ban_chay BOOLEAN DEFAULT FALSE,
  dang_kinh_doanh BOOLEAN DEFAULT TRUE,
  chat_lieu TEXT,
  chi_tiet_vai VARCHAR(100),
  mo_ta TEXT,
  bo_suu_tap VARCHAR(100),
  ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  ngay_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_sanpham_danhmuc FOREIGN KEY (ma_danh_muc)
    REFERENCES danh_muc(ma_danh_muc) ON DELETE RESTRICT,
  CONSTRAINT fk_sanpham_thuonghieu FOREIGN KEY (ma_thuong_hieu)
    REFERENCES thuong_hieu(ma_thuong_hieu) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. BANG BIEN THE SAN PHAM
CREATE TABLE IF NOT EXISTS bien_the_san_pham (
  ma_bien_the INT AUTO_INCREMENT PRIMARY KEY,
  ma_san_pham INT NOT NULL,
  kich_co VARCHAR(20) NOT NULL,
  mau_sac VARCHAR(60) NOT NULL,
  so_luong_ton INT NOT NULL DEFAULT 0,
  dang_con_hang BOOLEAN DEFAULT TRUE,
  UNIQUE KEY uq_bien_the (ma_san_pham, kich_co, mau_sac),
  CONSTRAINT fk_bienthe_sanpham FOREIGN KEY (ma_san_pham)
    REFERENCES san_pham(ma_san_pham) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. BANG SAN PHAM YEU THICH
CREATE TABLE IF NOT EXISTS yeu_thich (
  ma_yeu_thich INT AUTO_INCREMENT PRIMARY KEY,
  ma_khach_hang VARCHAR(50) NOT NULL,
  ma_san_pham INT NOT NULL,
  ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_yeu_thich (ma_khach_hang, ma_san_pham),
  CONSTRAINT fk_yeuthich_khachhang FOREIGN KEY (ma_khach_hang)
    REFERENCES khach_hang(ma_khach_hang) ON DELETE CASCADE,
  CONSTRAINT fk_yeuthich_sanpham FOREIGN KEY (ma_san_pham)
    REFERENCES san_pham(ma_san_pham) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. BANG DANH GIA SAN PHAM
CREATE TABLE IF NOT EXISTS danh_gia_san_pham (
  ma_danh_gia INT AUTO_INCREMENT PRIMARY KEY,
  ma_san_pham INT NOT NULL,
  ma_khach_hang VARCHAR(50) NULL,
  ten_nguoi_danh_gia VARCHAR(100) NOT NULL,
  so_sao TINYINT NOT NULL CHECK (so_sao BETWEEN 1 AND 5),
  noi_dung TEXT,
  kich_co_da_mua VARCHAR(20),
  mau_sac_da_mua VARCHAR(60),
  da_mua_hang BOOLEAN DEFAULT FALSE,
  ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_danhgia_sanpham FOREIGN KEY (ma_san_pham)
    REFERENCES san_pham(ma_san_pham) ON DELETE CASCADE,
  CONSTRAINT fk_danhgia_khachhang FOREIGN KEY (ma_khach_hang)
    REFERENCES khach_hang(ma_khach_hang) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. BANG MA GIAM GIA (gia_tri_giam = phan tram hoac so tien, theo loai_giam)
CREATE TABLE IF NOT EXISTS ma_giam_gia (
  ma_khuyen_mai INT AUTO_INCREMENT PRIMARY KEY,
  ma_code VARCHAR(50) UNIQUE NOT NULL,
  mo_ta VARCHAR(255),
  loai_giam ENUM('phan_tram', 'so_tien') NOT NULL DEFAULT 'phan_tram',
  gia_tri_giam INT NOT NULL,
  don_toi_thieu INT DEFAULT 0,
  giam_toi_da INT NULL,
  gioi_han_luot_dung INT NULL,
  da_su_dung INT DEFAULT 0,
  ngay_bat_dau DATETIME NULL,
  ngay_ket_thuc DATETIME NULL,
  dang_hoat_dong BOOLEAN DEFAULT TRUE,
  ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. BANG GIO HANG
CREATE TABLE IF NOT EXISTS gio_hang (
  ma_gio_hang VARCHAR(64) PRIMARY KEY,
  ma_phien VARCHAR(100) UNIQUE NOT NULL,
  ma_khach_hang VARCHAR(50) NULL,
  ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  ngay_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_giohang_khachhang FOREIGN KEY (ma_khach_hang)
    REFERENCES khach_hang(ma_khach_hang) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. BANG CHI TIET GIO HANG
CREATE TABLE IF NOT EXISTS chi_tiet_gio_hang (
  ma_chi_tiet_gio_hang INT AUTO_INCREMENT PRIMARY KEY,
  ma_gio_hang VARCHAR(64) NOT NULL,
  ma_bien_the INT NOT NULL,
  so_luong INT NOT NULL DEFAULT 1,
  ma_bo_phoi VARCHAR(50) NOT NULL DEFAULT '',
  ngay_them TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_giohang_bienthe_bo (ma_gio_hang, ma_bien_the, ma_bo_phoi),
  CONSTRAINT fk_ctgh_giohang FOREIGN KEY (ma_gio_hang)
    REFERENCES gio_hang(ma_gio_hang) ON DELETE CASCADE,
  CONSTRAINT fk_ctgh_bienthe FOREIGN KEY (ma_bien_the)
    REFERENCES bien_the_san_pham(ma_bien_the) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. BANG DON HANG
CREATE TABLE IF NOT EXISTS don_hang (
  ma_don_hang VARCHAR(50) PRIMARY KEY,
  ma_khach_hang VARCHAR(50) NULL,
  ma_khuyen_mai INT NULL,
  ma_quan_tri_xu_ly VARCHAR(50) NULL,
  ten_nguoi_nhan VARCHAR(120) NOT NULL,
  so_dien_thoai VARCHAR(30) NOT NULL,
  dia_chi_giao_hang TEXT NOT NULL,
  ghi_chu TEXT,
  tam_tinh INT NOT NULL,
  so_tien_giam INT DEFAULT 0,
  phi_van_chuyen INT DEFAULT 0,
  tong_tien INT NOT NULL,
  trang_thai_don_hang ENUM('Cho xac nhan', 'Dang chuan bi', 'Dang giao hang', 'Hoan thanh', 'Da huy') DEFAULT 'Cho xac nhan',
  ngay_dat TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  ngay_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_donhang_khachhang FOREIGN KEY (ma_khach_hang)
    REFERENCES khach_hang(ma_khach_hang) ON DELETE SET NULL,
  CONSTRAINT fk_donhang_khuyenmai FOREIGN KEY (ma_khuyen_mai)
    REFERENCES ma_giam_gia(ma_khuyen_mai) ON DELETE SET NULL,
  CONSTRAINT fk_donhang_quantri FOREIGN KEY (ma_quan_tri_xu_ly)
    REFERENCES tai_khoan_quan_tri(ma_quan_tri) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. BANG CHI TIET DON HANG
CREATE TABLE IF NOT EXISTS chi_tiet_don_hang (
  ma_chi_tiet INT AUTO_INCREMENT PRIMARY KEY,
  ma_don_hang VARCHAR(50) NOT NULL,
  ma_bien_the INT NULL,
  ten_san_pham VARCHAR(255) NOT NULL,
  ma_sku VARCHAR(50),
  kich_co VARCHAR(20) NOT NULL,
  mau_sac VARCHAR(60) NOT NULL,
  don_gia INT NOT NULL,
  so_luong INT NOT NULL DEFAULT 1,
  thanh_tien INT NOT NULL,
  CONSTRAINT fk_ctdh_donhang FOREIGN KEY (ma_don_hang)
    REFERENCES don_hang(ma_don_hang) ON DELETE CASCADE,
  CONSTRAINT fk_ctdh_bienthe FOREIGN KEY (ma_bien_the)
    REFERENCES bien_the_san_pham(ma_bien_the) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. BANG THANH TOAN
CREATE TABLE IF NOT EXISTS thanh_toan (
  ma_thanh_toan INT AUTO_INCREMENT PRIMARY KEY,
  ma_don_hang VARCHAR(50) NOT NULL,
  ma_giao_dich VARCHAR(100) UNIQUE NULL,
  phuong_thuc_thanh_toan ENUM('VietQR', 'The Quoc Te', 'COD', 'Vi dien tu') NOT NULL,
  so_tien INT NOT NULL,
  trang_thai ENUM('Cho thanh toan', 'Thanh cong', 'That bai', 'Hoan tien') DEFAULT 'Cho thanh toan',
  thoi_gian_thanh_toan TIMESTAMP NULL,
  noi_dung_giao_dich TEXT,
  ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_thanhtoan_donhang FOREIGN KEY (ma_don_hang)
    REFERENCES don_hang(ma_don_hang) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. BANG PHIEN CHATBOT AI
CREATE TABLE IF NOT EXISTS phien_chat_ai (
  ma_phien_chat VARCHAR(64) PRIMARY KEY,
  ma_khach_hang VARCHAR(50) NULL,
  ma_khach_vang_lai VARCHAR(100),
  tieu_de VARCHAR(255) DEFAULT 'Tu van phong cach thoi trang AI',
  ngu_canh_tu_van JSON NULL,
  ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  ngay_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_phienchat_khachhang FOREIGN KEY (ma_khach_hang)
    REFERENCES khach_hang(ma_khach_hang) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. BANG TIN NHAN CHATBOT AI
CREATE TABLE IF NOT EXISTS tin_nhan_chat_ai (
  ma_tin_nhan INT AUTO_INCREMENT PRIMARY KEY,
  ma_phien_chat VARCHAR(64) NOT NULL,
  nguoi_gui ENUM('khach_hang', 'tro_ly_ai') NOT NULL,
  noi_dung TEXT NOT NULL,
  danh_sach_ma_san_pham_goi_y JSON NULL,
  goi_y_nhanh JSON NULL,
  ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tinnhan_phienchat FOREIGN KEY (ma_phien_chat)
    REFERENCES phien_chat_ai(ma_phien_chat) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
