# K&M Fashion: Sơ đồ cơ sở dữ liệu (ERD)

Nguồn: `database/schema_web_thoi_trang_ai.sql` (MySQL 8, 19 bảng). Sơ đồ chỉ ghi các cột chính.

```mermaid
erDiagram
  khach_hang ||--o{ dia_chi_khach_hang : "có"
  khach_hang ||--o| ho_so_phong_cach : "có số đo"
  khach_hang ||--o{ yeu_thich : "lưu"
  khach_hang |o--o{ danh_gia_san_pham : "viết"
  khach_hang |o--o{ gio_hang : "có"
  khach_hang |o--o{ don_hang : "đặt"
  khach_hang |o--o{ phien_chat_ai : "trò chuyện"
  danh_muc |o--o{ danh_muc : "danh mục cha"
  danh_muc ||--o{ san_pham : "chứa"
  thuong_hieu |o--o{ san_pham : "sở hữu"
  san_pham ||--o{ bien_the_san_pham : "size x màu"
  san_pham ||--o{ yeu_thich : "được lưu"
  san_pham ||--o{ danh_gia_san_pham : "được đánh giá"
  gio_hang ||--o{ chi_tiet_gio_hang : "gồm"
  bien_the_san_pham ||--o{ chi_tiet_gio_hang : "nằm trong"
  ma_giam_gia |o--o{ don_hang : "áp dụng"
  tai_khoan_quan_tri |o--o{ don_hang : "xử lý"
  tai_khoan_quan_tri |o--o{ yeu_cau_quan_tri : "duyệt"
  don_hang ||--o{ chi_tiet_don_hang : "gồm"
  bien_the_san_pham |o--o{ chi_tiet_don_hang : "được mua"
  don_hang ||--o{ thanh_toan : "thanh toán"
  phien_chat_ai ||--o{ tin_nhan_chat_ai : "gồm"

  khach_hang {
    varchar ma_khach_hang PK
    varchar email UK
    varchar mat_khau "bcrypt"
    enum hang_thanh_vien
    int diem_tich_luy
  }
  tai_khoan_quan_tri {
    varchar ma_quan_tri PK
    varchar email UK
    varchar vai_tro
    varchar chi_nhanh
    boolean trang_thai_hoat_dong
  }
  yeu_cau_quan_tri {
    int ma_yeu_cau PK
    varchar email
    varchar so_dien_thoai
    varchar mat_khau "bcrypt"
    varchar vai_tro
    enum trang_thai "cho_duyet, da_duyet, tu_choi"
    varchar ma_quan_tri_xu_ly
  }
  san_pham {
    int ma_san_pham PK
    varchar ma_sku UK
    int ma_danh_muc FK
    int ma_thuong_hieu FK
    int gia_ban
    boolean dang_kinh_doanh "0 = tạm ẩn"
  }
  bien_the_san_pham {
    int ma_bien_the PK
    int ma_san_pham FK
    varchar kich_co
    varchar mau_sac
    int so_luong_ton
  }
  ma_giam_gia {
    int ma_khuyen_mai PK
    varchar ma_code UK
    enum loai_giam "phan_tram, so_tien"
    int gia_tri_giam
    int don_toi_thieu
    int gioi_han_luot_dung
  }
  chi_tiet_gio_hang {
    int ma_chi_tiet_gio_hang PK
    varchar ma_gio_hang FK
    int ma_bien_the FK
    varchar ma_bo_phoi "bộ lookbook, rỗng nếu mua lẻ"
    int so_luong
  }
  don_hang {
    varchar ma_don_hang PK
    varchar ma_khach_hang FK
    int ma_khuyen_mai FK
    int tam_tinh
    int so_tien_giam
    int phi_van_chuyen
    int tong_tien
    enum trang_thai_don_hang
  }
  chi_tiet_don_hang {
    int ma_chi_tiet PK
    varchar ma_don_hang FK
    int ma_bien_the FK
    int don_gia "giá lúc mua"
    int so_luong
  }
  thanh_toan {
    int ma_thanh_toan PK
    varchar ma_don_hang FK
    varchar ma_giao_dich UK
    enum phuong_thuc_thanh_toan
    enum trang_thai
  }
  bo_suu_tap {
    int ma_bo_suu_tap PK
    varchar ten_bo_suu_tap UK
    varchar nhan_mua
  }
```

## Ghi chú thiết kế

- **Tồn kho** nằm ở `bien_the_san_pham` (từng size x màu). Tồn kho của sản phẩm là tổng các biến thể.
- **`chi_tiet_don_hang`** lưu lại tên, SKU, đơn giá lúc mua, nên sửa giá sản phẩm không làm đổi đơn cũ.
- **`chi_tiet_gio_hang`** là duy nhất theo (giỏ, biến thể, bộ phối): cùng một món mua lẻ và mua trọn bộ là hai dòng, vì giá khác nhau.
- **Đặt lại mật khẩu** không cần bảng riêng: token JWT được ký kèm mật khẩu đang lưu, đổi mật khẩu xong thì token hết hiệu lực.
- **`bo_suu_tap`** chỉ chứa bộ sưu tập admin thêm sau; 4 bộ sưu tập gốc nằm trong `server/content.ts`. `san_pham.bo_suu_tap` lưu tên dạng chữ ("Tên (Mùa)"), không có khóa ngoại.
- **SKU** do server tự tạo theo danh mục khi thêm sản phẩm (`AB-0001`...).
- `phien_chat_ai`, `tin_nhan_chat_ai` và `dia_chi_khach_hang` đã có trong schema nhưng ứng dụng chưa dùng.
