import React, { useState } from "react";
import { useStore } from "../../context/StoreContext";
import { ProductCategoryKey, ProductColorOption } from "../../types";
import { SafeImage } from "../common/SafeImage";

const DEFAULT_GALLERY = [
  "https://lh3.googleusercontent.com/aida-public/AB6AXuDYZeAIqhdTAgoRroSkyoAQPnfBjxn5CI_UNJqZozbxtCZlCSYVAT91PXAZGPO9uFPqlQI8UqvXeFD9YGBCgIXyhwlb5poYqhJYlCR-Pw2rqgPjN4ojLy4omNbzRBKLIHysUGFJ8gfwEo5PlWDUzEO7h8l7l6_prchFVUvWJ95cyE2Jdp0fcH6gO1PjDNLUhyBfdnXcyE-ySWPkSpfyanxClj2vrYrs2QzqlB83za7MDSHQPr9mrRcR7A",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuDKhEwIzXXwu7n38IMdqbmEZsoWzVjA5NJZFt8tdiv0o90AuNeYZFn8pNA_r8DPFTDYn4gHNogRdkyriOAFq0nvoDTLknaFl2R5WrXUiUc2NWBBjfPvyKr-AqW_A_K2pqZ73_wAiB9-QRrXgaWzHHqiALb9GKldGxkUxY9g8aIT_LQgNtA8BlXdQEk79QAqTMF2e-6Tx2q9rnju_KzeKemSgruTXhlL5F1x43PriuLdncSHOyyBP1Dduw",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuCm6TC5PaD9_aucwYlggLQNg7XOXykRHp5x9WkYAkJ96gF5S4djP6nqpcTdS61RTHtNkClbGD2GSwUfu8JtrpkkSShVNe6-48g0ryRGH9JgOQLVJCkMgkMFqQLDgKKrN8nhKH4zPnbU6fuZBPnn1I8eyys-s9tmG4nV4Rj9qT1dIs968kGJ0heVmcz2JO30MhNqAqHKFx78e4-Y4q4_fWbeEkupkQDSfwFjGFubjUDpMZQc-Y1_EHRGvA",
];

export const AdminAddProductView: React.FC = () => {
  const { addProduct, navigate, showToast } = useStore();

  const [name, setName] = useState("Áo Blazer Dạ Cashmere Cắt May Tinh Xảo");
  const [brand, setBrand] = useState("K&M Fashion");
  const [sku, setSku] = useState("P09-BLAZER-2025");
  const [material, setMaterial] = useState("100% Cashmere dệt thủ công Biella");
  const [description, setDescription] = useState(
    "Mẫu áo Blazer may đo từ len Cashmere thượng hạng vùng Nội Mông, xử lý bề mặt nhung mờ tinh khiết. Phom dáng ve nhọn (Peak Lapel) phóng khoáng, đệm vai cấu trúc mềm tự nhiên kết hợp kỹ thuật đột ve thủ công (Pick stitching) mang lại vẻ vương giả nhưng tối giản tuyệt đối cho quý khách hàng Atelier."
  );

  const [images, setImages] = useState<string[]>(DEFAULT_GALLERY);
  const [sizes, setSizes] = useState<string[]>(["S", "M", "L", "XL", "May đo riêng (Bespoke)"]);
  const [newSizeInput, setNewSizeInput] = useState("");
  const [colors, setColors] = useState<ProductColorOption[]>([
    { name: "Xanh Rêu Atelier", hex: "#154539" },
    { name: "Đen Nhung Huyền", hex: "#1c1b1f" },
    { name: "Trắng Kem Tơ Tằm", hex: "#f4f1ea" },
    { name: "Nâu Tây Cổ Điển", hex: "#755940" },
  ]);
  const [newColorInput, setNewColorInput] = useState("");

  const [originalPrice, setOriginalPrice] = useState("2150000");
  const [salePrice, setSalePrice] = useState("1850000");
  const [stock, setStock] = useState(35);
  const [category, setCategory] = useState<ProductCategoryKey>("ao-blazer");
  const [collectionTag, setCollectionTag] = useState<"ss25" | "fw24" | "capsule" | "evening">(
    "fw24"
  );
  const [isNew, setIsNew] = useState(true);
  const [active, setActive] = useState(true);
  const [bespokeSupport, setBespokeSupport] = useState(true);

  const origNum = Number(originalPrice.replace(/\D/g, "")) || 0;
  const saleNum = Number(salePrice.replace(/\D/g, "")) || 0;
  const discountPct =
    origNum > 0 && saleNum > 0 && saleNum < origNum
      ? Math.round(((origNum - saleNum) / origNum) * 100)
      : 0;

  const insertMarkdown = (snippet: string) => {
    setDescription((prev) => `${prev}${prev.endsWith("\n") ? "" : " "}${snippet}`);
  };

  const handleUploadImages = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files)
      .slice(0, Math.max(0, 5 - images.length))
      .forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") {
            setImages((prev) => (prev.length < 5 ? [...prev, reader.result as string] : prev));
          }
        };
        reader.readAsDataURL(file);
      });
    e.target.value = "";
  };

  const handleAddSize = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && newSizeInput.trim()) {
      e.preventDefault();
      if (!sizes.includes(newSizeInput.trim())) {
        setSizes((prev) => [...prev, newSizeInput.trim()]);
      }
      setNewSizeInput("");
    }
  };

  const handleAddColor = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && newColorInput.trim()) {
      e.preventDefault();
      setColors((prev) => [...prev, { name: newColorInput.trim(), hex: "#2f5d50" }]);
      setNewColorInput("");
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!name.trim() || !sku.trim() || origNum <= 0) {
      showToast("Vui lòng nhập đầy đủ Tên sản phẩm, Mã SKU và Giá niêm yết > 0.", "warning");
      return;
    }

    const categoryMeta: Record<
      ProductCategoryKey,
      { label: string; group: "ao-dam" | "quan-tay" | "phu-kien"; tab: "women" | "accessories" }
    > = {
      "ao-blazer": { label: "Áo Sơ Mi & Blazer", group: "ao-dam", tab: "women" },
      "quan-tay": { label: "Quần Âu & Trousers", group: "quan-tay", tab: "women" },
      "vay-dam": { label: "Váy & Đầm Lụa", group: "ao-dam", tab: "women" },
      "trang-suc": { label: "Trang Sức Thủ Công", group: "phu-kien", tab: "accessories" },
      "kinh-mat": { label: "Kính Mắt Gọng Gỗ", group: "phu-kien", tab: "accessories" },
      "tui-xach": { label: "Túi Xách Da Mộc", group: "phu-kien", tab: "accessories" },
      "phu-kien": { label: "Phụ Kiện Khác", group: "phu-kien", tab: "accessories" },
    };

    const finalPrice = saleNum > 0 && saleNum < origNum ? saleNum : origNum;
    const meta = categoryMeta[category];

    addProduct({
      sku: sku.trim().toUpperCase(),
      name: name.trim(),
      brand: brand.trim() || "K&M Fashion",
      category,
      categoryLabel: meta.label,
      filterGroup: meta.group,
      collectionTag,
      price: finalPrice,
      originalPrice: saleNum > 0 && saleNum < origNum ? origNum : undefined,
      discountBadge: discountPct > 0 ? `-${discountPct}%` : undefined,
      badge: isNew ? "MỚI" : "TIÊU CHUẨN",
      isNew,
      isBestseller: false,
      bestsellerTab: meta.tab,
      stock: Math.max(0, stock),
      maxStock: Math.max(50, stock),
      material: material.trim() || "Chất liệu tự nhiên Atelier",
      description: description.trim(),
      image: images[0] || DEFAULT_GALLERY[0],
      gallery: images,
      sizes: sizes.length > 0 ? sizes : ["M", "L"],
      colors: colors.length > 0 ? colors : [{ name: "Xanh Rêu Atelier", hex: "#154539" }],
      active,
      bespokeSupport,
    });

    navigate("admin-products");
  };

  return (
    <div className="flex flex-col w-full pb-space-xl">
      {/* Validation Banner */}
      <div className="mb-space-lg bg-surface-container-low rounded-lg p-space-md shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-space-sm">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
            <span className="material-symbols-outlined text-[18px]">verified</span>
          </div>
          <div className="flex flex-col">
            <span className="font-label-md text-label-md text-on-surface font-semibold">
              Quy chuẩn dữ liệu Atelier kích hoạt
            </span>
            <span className="font-body-sm text-body-sm text-on-surface-variant">
              Hệ thống tự động đồng bộ tồn kho và xác thực mã SKU Atelier theo tiêu chuẩn may đo cao cấp.
            </span>
          </div>
        </div>
        <div className="flex items-center gap-space-xs text-primary font-label-sm text-label-sm tracking-wider uppercase bg-primary-fixed/40 px-space-sm py-space-xs rounded self-start sm:self-auto">
          <span className="inline-block w-2 h-2 rounded-full bg-primary animate-pulse" />
          Sẵn sàng ghi nhận
        </div>
      </div>

      {/* Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-md mb-space-xl">
        <div className="flex flex-col gap-space-xs">
          <div className="flex items-center gap-space-xs text-on-surface-variant font-caption text-caption tracking-wider uppercase">
            <span>K&amp;M Fashion</span>
            <span>/</span>
            <span>K&amp;M Admin Portal</span>
          </div>
          <div className="flex items-baseline gap-space-sm flex-wrap">
            <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
              Tạo Mới Sản Phẩm May Đo
            </h1>
            <span className="font-caption text-caption px-space-sm py-0.5 rounded bg-surface-container-high text-on-surface-variant tracking-wider uppercase font-semibold">
              Mã: NEW-ITEM
            </span>
          </div>
        </div>

        <div className="flex items-center gap-space-sm self-start md:self-auto">
          <button
            type="button"
            onClick={() => navigate("admin-products")}
            className="inline-flex items-center justify-center px-space-lg py-2.5 rounded text-on-surface hover:bg-surface-container-high font-label-md text-label-md transition-colors"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={() => handleSubmit()}
            className="inline-flex items-center gap-space-xs px-space-lg py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container shadow-sm font-label-md text-label-md font-medium transition-all group"
          >
            <span className="material-symbols-outlined text-[18px] group-hover:scale-110 transition-transform">
              check
            </span>
            <span>Lưu sản phẩm</span>
          </button>
        </div>
      </div>

      {/* Main 12-Col Form */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-desktop items-start">
        {/* Left Column (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-space-lg">
          {/* Card 1: Thông tin chung */}
          <section className="bg-surface-container-lowest rounded-lg p-space-xl shadow-sm border border-outline-variant/15">
            <div className="flex items-center justify-between pb-space-md mb-space-lg bg-surface-container-low/50 -mx-space-xl -mt-space-xl px-space-xl pt-space-md rounded-t-lg">
              <div className="flex items-center gap-space-sm">
                <span className="material-symbols-outlined text-primary text-[20px]">edit_note</span>
                <h2 className="font-headline-sm text-headline-sm text-on-surface">Thông tin chung</h2>
              </div>
              <span className="font-caption text-caption text-on-surface-variant uppercase tracking-wider">
                Mục bắt buộc *
              </span>
            </div>

            <div className="flex flex-col gap-space-lg">
              <div className="flex flex-col gap-space-xs">
                <label className="font-label-md text-label-md text-on-surface font-medium">
                  Tên sản phẩm <span className="text-error">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full h-11 px-space-md rounded bg-surface-container-low text-on-surface font-body-lg text-body-lg focus:outline-none focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary transition-all shadow-inner"
                />
                <span className="font-caption text-caption text-on-surface-variant">
                  Tên hiển thị độc quyền trên catalog lookbook và hóa đơn may đo.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-md">
                <div className="flex flex-col gap-space-xs">
                  <label className="font-label-md text-label-md text-on-surface font-medium">
                    Thương hiệu <span className="text-error">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined absolute left-3 text-outline text-[18px]">
                      verified
                    </span>
                    <input
                      type="text"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      required
                      className="w-full h-11 pl-10 pr-space-md rounded bg-surface-container-low text-on-surface font-body-md text-body-md font-medium focus:outline-none focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary shadow-inner"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-space-xs">
                  <label className="font-label-md text-label-md text-on-surface font-medium">
                    Mã SKU Atelier <span className="text-error">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined absolute left-3 text-outline text-[18px]">
                      barcode
                    </span>
                    <input
                      type="text"
                      value={sku}
                      onChange={(e) => setSku(e.target.value)}
                      required
                      className="w-full h-11 pl-10 pr-space-md rounded bg-surface-container-low text-on-surface font-label-md text-label-md tracking-wider font-semibold focus:outline-none focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary uppercase shadow-inner"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-space-xs">
                  <label className="font-label-md text-label-md text-on-surface font-medium">
                    Chất liệu chính
                  </label>
                  <input
                    type="text"
                    value={material}
                    onChange={(e) => setMaterial(e.target.value)}
                    className="w-full h-11 px-space-md rounded bg-surface-container-low text-on-surface font-body-md text-body-md focus:outline-none focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary shadow-inner"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-space-xs">
                <div className="flex items-center justify-between">
                  <label className="font-label-md text-label-md text-on-surface font-medium">
                    Mô tả chi tiết &amp; Cảm hứng thiết kế <span className="text-error">*</span>
                  </label>
                  <span className="font-caption text-caption text-outline">Rich-Text Markdown</span>
                </div>
                <div className="flex items-center gap-space-xs p-1.5 bg-surface-container-high rounded-t-lg">
                  <button
                    type="button"
                    onClick={() => insertMarkdown("**Vải tự nhiên**")}
                    title="Đậm"
                    className="p-1 rounded hover:bg-surface-container-lowest text-on-surface-variant"
                  >
                    <span className="material-symbols-outlined text-[16px]">format_bold</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => insertMarkdown("*May đo thủ công*")}
                    title="Nghiêng"
                    className="p-1 rounded hover:bg-surface-container-lowest text-on-surface-variant"
                  >
                    <span className="material-symbols-outlined text-[16px]">format_italic</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => insertMarkdown("\n- Đường chỉ đột ve tinh xảo")}
                    title="Gạch đầu dòng"
                    className="p-1 rounded hover:bg-surface-container-lowest text-on-surface-variant"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      format_list_bulleted
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => insertMarkdown("\n> Triết lý K&M Atelier")}
                    title="Trích dẫn"
                    className="p-1 rounded hover:bg-surface-container-lowest text-on-surface-variant"
                  >
                    <span className="material-symbols-outlined text-[16px]">format_quote</span>
                  </button>
                </div>
                <textarea
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-space-md rounded-b-lg bg-surface-container-low text-on-surface font-body-md text-body-md leading-relaxed focus:outline-none focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary transition-all resize-y shadow-inner"
                />
              </div>
            </div>
          </section>

          {/* Card 2: Hình ảnh sản phẩm */}
          <section className="bg-surface-container-lowest rounded-lg p-space-xl shadow-sm border border-outline-variant/15">
            <div className="flex items-center justify-between pb-space-md mb-space-lg bg-surface-container-low/50 -mx-space-xl -mt-space-xl px-space-xl pt-space-md rounded-t-lg">
              <div className="flex items-center gap-space-sm">
                <span className="material-symbols-outlined text-primary text-[20px]">
                  photo_library
                </span>
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  Hình ảnh sản phẩm
                </h2>
              </div>
              <span className="font-label-sm text-label-sm text-primary uppercase font-bold tracking-wider">
                {images.length}/5 Tệp đã tải
              </span>
            </div>

            <div className="flex flex-col gap-space-md">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-space-md">
                {images.map((imgUrl, idx) => (
                  <div
                    key={idx}
                    className="group relative aspect-[3/4] rounded-lg overflow-hidden bg-surface-container-high shadow-sm"
                  >
                    <SafeImage
                      src={imgUrl}
                      alt={`Ảnh sản phẩm ${idx + 1}`}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-primary/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-space-sm text-on-primary">
                      {idx !== 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setImages((prev) => [
                              imgUrl,
                              ...prev.filter((_, i) => i !== idx),
                            ])
                          }
                          title="Đặt làm ảnh bìa"
                          className="w-8 h-8 rounded-full bg-surface-container-lowest/20 hover:bg-surface-container-lowest text-on-primary hover:text-on-surface flex items-center justify-center transition-colors"
                        >
                          <span className="material-symbols-outlined text-[18px]">star</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                        title="Xóa ảnh"
                        className="w-8 h-8 rounded-full bg-error-container hover:bg-error text-error hover:text-on-error flex items-center justify-center transition-colors"
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>
                    {idx === 0 && (
                      <span className="absolute top-2 left-2 bg-on-surface/80 backdrop-blur-sm text-surface-container-lowest font-caption text-caption px-space-xs py-0.5 rounded tracking-wider">
                        ẢNH BÌA
                      </span>
                    )}
                  </div>
                ))}

                {images.length < 5 && (
                  <label className="group relative aspect-[3/4] rounded-lg bg-surface-container-low hover:bg-surface-container-high cursor-pointer transition-colors flex flex-col items-center justify-center p-space-sm text-center border-2 border-dashed border-outline-variant/60">
                    <div className="w-10 h-10 rounded-full bg-surface-container-lowest shadow-sm flex items-center justify-center text-primary group-hover:scale-110 transition-transform mb-space-xs">
                      <span className="material-symbols-outlined text-[24px]">add</span>
                    </div>
                    <span className="font-label-md text-label-md text-on-surface font-medium">
                      Tải ảnh lên
                    </span>
                    <span className="font-caption text-caption text-on-surface-variant mt-1">
                      (Tối đa 5 ảnh)
                    </span>
                    <input
                      type="file"
                      accept="image/png, image/jpeg, image/webp"
                      multiple
                      onChange={handleUploadImages}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <div className="flex items-center gap-space-xs text-on-surface-variant font-caption text-caption">
                <span className="material-symbols-outlined text-[16px] text-outline">info</span>
                <span>
                  Hỗ trợ định dạng JPG, PNG, WEBP. Tối đa 5MB mỗi ảnh. Khuyến nghị tỷ lệ chuẩn studio 3:4.
                </span>
              </div>
            </div>
          </section>

          {/* Card 3: Biến thể & Kích thước */}
          <section className="bg-surface-container-lowest rounded-lg p-space-xl shadow-sm border border-outline-variant/15">
            <div className="flex items-center justify-between pb-space-md mb-space-lg bg-surface-container-low/50 -mx-space-xl -mt-space-xl px-space-xl pt-space-md rounded-t-lg">
              <div className="flex items-center gap-space-sm">
                <span className="material-symbols-outlined text-primary text-[20px]">tune</span>
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  Biến thể &amp; Kích thước may đo
                </h2>
              </div>
            </div>

            <div className="flex flex-col gap-space-lg">
              <div className="flex flex-col gap-space-xs">
                <label className="font-label-md text-label-md text-on-surface font-medium">
                  Kích cỡ có sẵn (Nhấn Enter để thêm)
                </label>
                <div className="flex flex-wrap gap-space-xs p-2 bg-surface-container-low rounded-lg min-h-[44px] items-center">
                  {sizes.map((sz) => {
                    const isBespoke = sz.toLowerCase().includes("bespoke");
                    return (
                      <span
                        key={sz}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded font-label-md text-label-md shadow-sm ${
                          isBespoke
                            ? "bg-primary text-on-primary"
                            : "bg-surface-container-lowest text-on-surface"
                        }`}
                      >
                        {isBespoke && (
                          <span className="material-symbols-outlined text-[14px]">straighten</span>
                        )}
                        <span>{isBespoke ? sz : `Size ${sz}`}</span>
                        <button
                          type="button"
                          onClick={() => setSizes((prev) => prev.filter((x) => x !== sz))}
                          className="opacity-70 hover:opacity-100 flex items-center"
                        >
                          <span className="material-symbols-outlined text-[14px]">close</span>
                        </button>
                      </span>
                    );
                  })}
                  <input
                    type="text"
                    value={newSizeInput}
                    onChange={(e) => setNewSizeInput(e.target.value)}
                    onKeyDown={handleAddSize}
                    placeholder="+ Thêm cỡ..."
                    className="bg-transparent border-none outline-none font-body-sm text-body-sm px-2 text-on-surface placeholder:text-outline w-28"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-space-xs">
                <label className="font-label-md text-label-md text-on-surface font-medium">
                  Màu sắc khả dụng (Nhấn Enter để thêm)
                </label>
                <div className="flex flex-wrap gap-space-xs p-2 bg-surface-container-low rounded-lg min-h-[44px] items-center">
                  {colors.map((c) => (
                    <span
                      key={c.name}
                      className="inline-flex items-center gap-2 px-3 py-1 bg-surface-container-lowest rounded text-on-surface font-label-md text-label-md shadow-sm"
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-outline-variant/50 shadow-sm"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{c.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setColors((prev) => prev.filter((item) => item.name !== c.name))
                        }
                        className="text-outline hover:text-error flex items-center"
                      >
                        <span className="material-symbols-outlined text-[14px]">close</span>
                      </button>
                    </span>
                  ))}
                  <input
                    type="text"
                    value={newColorInput}
                    onChange={(e) => setNewColorInput(e.target.value)}
                    onKeyDown={handleAddColor}
                    placeholder="+ Thêm màu..."
                    className="bg-transparent border-none outline-none font-body-sm text-body-sm px-2 text-on-surface placeholder:text-outline w-28"
                  />
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column (4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-space-lg">
          {/* Giá & Tồn kho */}
          <section className="bg-surface-container-lowest rounded-lg p-space-xl shadow-sm border border-outline-variant/15">
            <div className="flex items-center justify-between pb-space-md mb-space-lg bg-surface-container-low/50 -mx-space-xl -mt-space-xl px-space-xl pt-space-md rounded-t-lg">
              <div className="flex items-center gap-space-sm">
                <span className="material-symbols-outlined text-primary text-[20px]">payments</span>
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  Giá &amp; Tồn kho
                </h2>
              </div>
              <span className="font-caption text-caption text-on-surface-variant uppercase">VNĐ</span>
            </div>

            <div className="flex flex-col gap-space-md">
              <div className="flex flex-col gap-space-xs">
                <label className="font-label-md text-label-md text-on-surface font-medium">
                  Giá niêm yết (VNĐ) <span className="text-error">*</span>
                </label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    required
                    className="w-full h-11 px-space-md pr-10 rounded bg-surface-container-low text-on-surface font-title-md text-title-md font-semibold text-right focus:outline-none focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary shadow-inner"
                  />
                  <span className="absolute right-3 font-label-md text-label-md text-on-surface-variant font-medium">
                    ₫
                  </span>
                </div>
                <span className="font-caption text-caption text-on-surface-variant">
                  Quy tắc xác thực: Bắt buộc &gt; 0
                </span>
              </div>

              <div className="flex flex-col gap-space-xs">
                <div className="flex items-center justify-between">
                  <label className="font-label-md text-label-md text-on-surface font-medium">
                    Giá khuyến mãi (VNĐ)
                  </label>
                  {discountPct > 0 && (
                    <span className="font-caption text-caption text-tertiary font-semibold uppercase bg-secondary-container/60 px-1.5 py-0.5 rounded">
                      -{discountPct}%
                    </span>
                  )}
                </div>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={salePrice}
                    onChange={(e) => setSalePrice(e.target.value)}
                    className="w-full h-11 px-space-md pr-10 rounded bg-surface-container-low text-on-surface font-title-md text-title-md font-semibold text-right focus:outline-none focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary shadow-inner"
                  />
                  <span className="absolute right-3 font-label-md text-label-md text-on-surface-variant font-medium">
                    ₫
                  </span>
                </div>
                <span className="font-caption text-caption text-outline">
                  Không bắt buộc, chỉ nhập khi có ưu đãi.
                </span>
              </div>

              <div className="flex flex-col gap-space-xs pt-space-xs">
                <label className="font-label-md text-label-md text-on-surface font-medium">
                  Số lượng sẵn có <span className="text-error">*</span>
                </label>
                <div className="flex items-center bg-surface-container-low rounded h-11 px-2 shadow-inner">
                  <button
                    type="button"
                    onClick={() => setStock((s) => Math.max(0, s - 1))}
                    className="w-8 h-8 rounded bg-surface-container-lowest hover:bg-surface-container-high text-on-surface flex items-center justify-center font-bold text-lg shadow-sm"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min={0}
                    value={stock}
                    onChange={(e) => setStock(Math.max(0, Number(e.target.value) || 0))}
                    required
                    className="w-full h-full text-center bg-transparent border-none outline-none font-title-md text-title-md font-semibold text-on-surface"
                  />
                  <button
                    type="button"
                    onClick={() => setStock((s) => s + 1)}
                    className="w-8 h-8 rounded bg-surface-container-lowest hover:bg-surface-container-high text-on-surface flex items-center justify-center font-bold text-lg shadow-sm"
                  >
                    +
                  </button>
                </div>
                <span className="font-caption text-caption text-on-surface-variant">
                  Sản phẩm bao gồm các cỡ hoàn thiện tại xưởng.
                </span>
              </div>
            </div>
          </section>

          {/* Phân loại cửa hàng */}
          <section className="bg-surface-container-lowest rounded-lg p-space-xl shadow-sm border border-outline-variant/15">
            <div className="flex items-center justify-between pb-space-md mb-space-lg bg-surface-container-low/50 -mx-space-xl -mt-space-xl px-space-xl pt-space-md rounded-t-lg">
              <div className="flex items-center gap-space-sm">
                <span className="material-symbols-outlined text-primary text-[20px]">category</span>
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  Phân loại cửa hàng
                </h2>
              </div>
            </div>

            <div className="flex flex-col gap-space-md">
              <div className="flex flex-col gap-space-xs">
                <label className="font-label-md text-label-md text-on-surface font-medium">
                  Danh mục sản phẩm <span className="text-error">*</span>
                </label>
                <div className="relative flex items-center">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategoryKey)}
                    className="w-full h-11 px-space-md pr-10 rounded bg-surface-container-low text-on-surface font-body-md text-body-md appearance-none focus:outline-none focus:ring-1 focus:ring-primary shadow-inner"
                  >
                    <option value="ao-blazer">Áo sơ mi &amp; Blazer</option>
                    <option value="vay-dam">Váy &amp; Đầm lụa</option>
                    <option value="quan-tay">Quần tây may đo</option>
                    <option value="tui-xach">Túi xách da thủ công</option>
                    <option value="trang-suc">Trang sức thủ công</option>
                    <option value="kinh-mat">Kính mắt gọng gỗ</option>
                    <option value="phu-kien">Phụ kiện lụa &amp; da</option>
                  </select>
                  <span className="material-symbols-outlined absolute right-3 pointer-events-none text-outline text-[20px]">
                    expand_more
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-space-xs">
                <label className="font-label-md text-label-md text-on-surface font-medium">
                  Bộ sưu tập mùa (Collection)
                </label>
                <div className="relative flex items-center">
                  <select
                    value={collectionTag}
                    onChange={(e) =>
                      setCollectionTag(
                        e.target.value as "ss25" | "fw24" | "capsule" | "evening"
                      )
                    }
                    className="w-full h-11 px-space-md pr-10 rounded bg-surface-container-low text-on-surface font-body-md text-body-md appearance-none focus:outline-none focus:ring-1 focus:ring-primary shadow-inner"
                  >
                    <option value="fw24">Bộ sưu tập Thu Đông (Timeless Heritage)</option>
                    <option value="ss25">Bộ sưu tập Xuân Hè 2025 (Urban Botanical)</option>
                    <option value="capsule">Signature Heritage Capsule</option>
                    <option value="evening">Atelier Evening Exclusive</option>
                  </select>
                  <span className="material-symbols-outlined absolute right-3 pointer-events-none text-outline text-[20px]">
                    expand_more
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Trạng thái vận hành */}
          <section className="bg-surface-container-lowest rounded-lg p-space-xl shadow-sm border border-outline-variant/15">
            <div className="flex items-center justify-between pb-space-md mb-space-lg bg-surface-container-low/50 -mx-space-xl -mt-space-xl px-space-xl pt-space-md rounded-t-lg">
              <div className="flex items-center gap-space-sm">
                <span className="material-symbols-outlined text-primary text-[20px]">toggle_on</span>
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  Trạng thái vận hành
                </h2>
              </div>
            </div>

            <div className="flex flex-col gap-space-md">
              <div className="flex items-center justify-between py-1">
                <div className="flex flex-col pr-2">
                  <span className="font-label-md text-label-md text-on-surface font-medium">
                    Sản phẩm mới (New Arrival)
                  </span>
                  <span className="font-caption text-caption text-on-surface-variant">
                    Gắn nhãn ribbon nổi bật ở đầu Lookbook
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={isNew}
                    onChange={(e) => setIsNew(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-surface-container-high rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-surface-container-lowest after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary shadow-inner" />
                </label>
              </div>

              <div className="flex items-center justify-between py-1">
                <div className="flex flex-col pr-2">
                  <span className="font-label-md text-label-md text-on-surface font-medium">
                    Kích hoạt mở bán ngay
                  </span>
                  <span className="font-caption text-caption text-on-surface-variant">
                    Cho phép khách hàng đặt hàng trực tuyến
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-surface-container-high rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-surface-container-lowest after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary shadow-inner" />
                </label>
              </div>

              <div className="flex items-center justify-between py-1">
                <div className="flex flex-col pr-2">
                  <span className="font-label-md text-label-md text-on-surface font-medium">
                    Hỗ trợ may đo số đo riêng
                  </span>
                  <span className="font-caption text-caption text-on-surface-variant">
                    Kích hoạt ghi chú thông số hình thể
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={bespokeSupport}
                    onChange={(e) => setBespokeSupport(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-surface-container-high rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-surface-container-lowest after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary shadow-inner" />
                </label>
              </div>
            </div>
          </section>
        </div>
      </form>
    </div>
  );
};
