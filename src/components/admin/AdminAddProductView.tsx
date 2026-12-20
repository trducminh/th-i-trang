import React, { useState } from "react";
import { useStore } from "../../context/StoreContext";
import { CollectionTag, ProductCategoryKey, ProductColorOption } from "../../types";
import { SafeImage } from "../common/SafeImage";
import { api } from "../../api";
import { VariantStockTable, variantKey } from "./VariantStockTable";
import { AdminBulkImport } from "./AdminBulkImport";

export const AdminAddProductView: React.FC = () => {
  const { addProduct, navigate, showToast, categories, collections, addCategory, addCollection } = useStore();
  const [uploading, setUploading] = useState(0);
  const [bulkMode, setBulkMode] = useState(false);

  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [material, setMaterial] = useState("");
  const [description, setDescription] = useState("");

  const [images, setImages] = useState<string[]>([]);
  const [sizes, setSizes] = useState<string[]>(["S", "M", "L", "XL"]);
  const [newSizeInput, setNewSizeInput] = useState("");
  const [colors, setColors] = useState<ProductColorOption[]>([
    { name: "Xanh Rêu Atelier", hex: "#154539" },
    { name: "Đen Nhung Huyền", hex: "#1c1b1f" },
    { name: "Trắng Kem Tơ Tằm", hex: "#f4f1ea" },
    { name: "Nâu Tây Cổ Điển", hex: "#755940" },
  ]);
  const [newColorInput, setNewColorInput] = useState("");

  const [originalPrice, setOriginalPrice] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [stocks, setStocks] = useState<Record<string, number>>({});
  const variants = sizes.flatMap((s) =>
    colors.map((c) => ({ size: s, color: c.name, stock: stocks[variantKey(s, c.name)] ?? 0 }))
  );
  const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);
  const fillStocks = (n: number) =>
    setStocks(Object.fromEntries(variants.map((v) => [variantKey(v.size, v.color), n])));
  const [category, setCategory] = useState<ProductCategoryKey>("ao-blazer");
  const [collectionTag, setCollectionTag] = useState<CollectionTag>("fw24");
  const [isNew, setIsNew] = useState(true);
  const [active, setActive] = useState(true);

  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryGroup, setNewCategoryGroup] = useState<"thoi-trang" | "phu-kien">("thoi-trang");
  const [addingCollection, setAddingCollection] = useState(false);
  const [newCollectionTitle, setNewCollectionTitle] = useState("");
  const [newCollectionSeason, setNewCollectionSeason] = useState("");

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    const created = await addCategory(newCategoryName.trim(), newCategoryGroup);
    if (!created) return;
    setCategory(created.key);
    setNewCategoryName("");
    setAddingCategory(false);
  };

  const handleAddCollection = async () => {
    if (!newCollectionTitle.trim()) return;
    const created = await addCollection(newCollectionTitle.trim(), newCollectionSeason.trim());
    if (!created) return;
    setCollectionTag(created.category);
    setNewCollectionTitle("");
    setNewCollectionSeason("");
    setAddingCollection(false);
  };

  const origNum = Number(originalPrice.replace(/\D/g, "")) || 0;
  const saleNum = Number(salePrice.replace(/\D/g, "")) || 0;
  const discountPct =
    origNum > 0 && saleNum > 0 && saleNum < origNum
      ? Math.round(((origNum - saleNum) / origNum) * 100)
      : 0;

  const handleUploadImages = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files)
      .slice(0, Math.max(0, 5 - images.length))
      .forEach((file) => {
        if (file.size > 5 * 1024 * 1024) {
          showToast(`Ảnh "${file.name}" vượt quá 5MB.`, "warning");
          return;
        }
        const reader = new FileReader();
        reader.onload = async () => {
          if (typeof reader.result !== "string") return;
          setUploading((n) => n + 1);
          try {
            const { url } = await api.uploadImage(reader.result);
            setImages((prev) => (prev.length < 5 ? [...prev, url] : prev));
          } catch (err) {
            showToast(err instanceof Error ? err.message : "Không tải ảnh lên được.", "error");
          } finally {
            setUploading((n) => n - 1);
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
      if (!colors.some((c) => c.name === newColorInput.trim())) {
        setColors((prev) => [...prev, { name: newColorInput.trim(), hex: "#2f5d50" }]);
      }
      setNewColorInput("");
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!name.trim() || origNum <= 0) {
      showToast("Vui lòng nhập Tên sản phẩm và Giá niêm yết > 0.", "warning");
      return;
    }
    if (sizes.length === 0 || colors.length === 0) {
      showToast("Vui lòng thêm ít nhất một size và một màu.", "warning");
      return;
    }
    if (uploading > 0) {
      showToast("Ảnh đang được tải lên, vui lòng đợi.", "warning");
      return;
    }
    if (images.length === 0) {
      showToast("Vui lòng tải lên ít nhất một ảnh sản phẩm.", "warning");
      return;
    }
    const meta = categories.find((c) => c.key === category);
    if (!meta) {
      showToast("Vui lòng chọn danh mục sản phẩm.", "warning");
      return;
    }
    const finalPrice = saleNum > 0 && saleNum < origNum ? saleNum : origNum;

    const created = await addProduct({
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
      bestsellerTab: meta.group === "phu-kien" ? "accessories" : "women",
      stock: totalStock,
      maxStock: Math.max(50, totalStock),
      variants,
      material: material.trim() || "Chất liệu tự nhiên Atelier",
      description: description.trim(),
      image: images[0],
      gallery: images,
      sizes,
      colors,
      active,
    });

    if (created) navigate("admin-products");
  };

  if (bulkMode) return <AdminBulkImport onBack={() => setBulkMode(false)} />;

  return (
    <div className="flex flex-col w-full pb-space-xl">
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
              Tạo Mới Sản Phẩm
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-space-sm self-start md:self-auto">
          <button
            type="button"
            onClick={() => setBulkMode(true)}
            className="inline-flex items-center gap-space-xs px-space-lg py-2.5 rounded border border-outline-variant text-on-surface hover:bg-surface-container-high font-label-md text-label-md transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">upload_file</span>
            <span>Thêm nhiều</span>
          </button>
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
                  placeholder="VD: Áo Blazer Linen Xanh Rêu"
                  required
                  className="w-full h-11 px-space-md rounded bg-surface-container-low text-on-surface font-body-lg text-body-lg focus:outline-none focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary transition-all shadow-inner"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
                <div className="flex flex-col gap-space-xs">
                  <label className="font-label-md text-label-md text-on-surface font-medium">
                    Thương hiệu
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined absolute left-3 text-outline text-[18px]">
                      verified
                    </span>
                    <input
                      type="text"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      placeholder="Để trống = K&M Fashion"
                      className="w-full h-11 pl-10 pr-space-md rounded bg-surface-container-low text-on-surface font-body-md text-body-md font-medium focus:outline-none focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary shadow-inner"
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
                    placeholder="VD: 100% Linen"
                    className="w-full h-11 px-space-md rounded bg-surface-container-low text-on-surface font-body-md text-body-md focus:outline-none focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary shadow-inner"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-space-xs">
                <div className="flex items-center justify-between">
                  <label className="font-label-md text-label-md text-on-surface font-medium">
                    Mô tả chi tiết &amp; Cảm hứng thiết kế <span className="text-error">*</span>
                  </label>
                </div>
                <textarea
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mô tả chất liệu, phom dáng, cảm hứng thiết kế..."
                  className="w-full p-space-md rounded-lg bg-surface-container-low text-on-surface font-body-md text-body-md leading-relaxed focus:outline-none focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary transition-all resize-y shadow-inner"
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
                  Biến thể &amp; Kích thước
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
                    return (
                      <span
                        key={sz}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded font-label-md text-label-md shadow-sm bg-surface-container-lowest text-on-surface"
                      >
                        <span>{`Size ${sz}`}</span>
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
                    placeholder="VD: 1500000"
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
                    placeholder="Để trống nếu không giảm giá"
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
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label-md text-label-md text-on-surface font-medium">
                    Tồn kho từng size / màu (tổng {totalStock})
                  </span>
                  <label className="flex items-center gap-1.5 text-caption text-on-surface-variant">
                    Điền tất cả
                    <input
                      type="number"
                      min={0}
                      placeholder="0"
                      onChange={(e) => fillStocks(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                      className="w-16 h-8 px-2 rounded bg-surface-container-low text-on-surface outline-none focus:ring-1 focus:ring-primary"
                    />
                  </label>
                </div>
                <VariantStockTable
                  sizes={sizes}
                  colors={colors.map((c) => c.name)}
                  stocks={stocks}
                  onChange={(key, n) => setStocks((prev) => ({ ...prev, [key]: n }))}
                />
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
                <div className="flex items-center justify-between">
                  <label className="font-label-md text-label-md text-on-surface font-medium">
                    Danh mục sản phẩm <span className="text-error">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setAddingCategory((v) => !v)}
                    className="inline-flex items-center gap-1 text-primary font-label-sm text-label-sm hover:underline"
                  >
                    <span className="material-symbols-outlined text-[16px]">{addingCategory ? "close" : "add"}</span>
                    {addingCategory ? "Đóng" : "Thêm mới"}
                  </button>
                </div>
                <div className="relative flex items-center">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategoryKey)}
                    className="w-full h-11 px-space-md pr-10 rounded bg-surface-container-low text-on-surface font-body-md text-body-md appearance-none focus:outline-none focus:ring-1 focus:ring-primary shadow-inner"
                  >
                    {categories.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <span className="material-symbols-outlined absolute right-3 pointer-events-none text-outline text-[20px]">
                    expand_more
                  </span>
                </div>
                {addingCategory && (
                  <div className="flex flex-col gap-space-xs p-space-sm rounded bg-surface-container-low">
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddCategory();
                        }
                      }}
                      placeholder="Tên danh mục mới, VD: Giày Da"
                      maxLength={100}
                      className="w-full h-10 px-space-md rounded bg-surface-container-lowest text-on-surface font-body-md text-body-md focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    <div className="flex items-center gap-space-xs">
                      <select
                        value={newCategoryGroup}
                        onChange={(e) => setNewCategoryGroup(e.target.value as "thoi-trang" | "phu-kien")}
                        className="flex-1 h-10 px-space-sm rounded bg-surface-container-lowest text-on-surface font-body-sm text-body-sm focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="thoi-trang">Thuộc nhóm Thời trang</option>
                        <option value="phu-kien">Thuộc nhóm Phụ kiện</option>
                      </select>
                      <button
                        type="button"
                        onClick={handleAddCategory}
                        className="h-10 px-space-md rounded bg-primary text-on-primary font-label-md text-label-md hover:bg-primary-container"
                      >
                        Thêm
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-space-xs">
                <div className="flex items-center justify-between">
                  <label className="font-label-md text-label-md text-on-surface font-medium">
                    Bộ sưu tập mùa (Collection)
                  </label>
                  <button
                    type="button"
                    onClick={() => setAddingCollection((v) => !v)}
                    className="inline-flex items-center gap-1 text-primary font-label-sm text-label-sm hover:underline"
                  >
                    <span className="material-symbols-outlined text-[16px]">{addingCollection ? "close" : "add"}</span>
                    {addingCollection ? "Đóng" : "Thêm mới"}
                  </button>
                </div>
                <div className="relative flex items-center">
                  <select
                    value={collectionTag}
                    onChange={(e) => setCollectionTag(e.target.value as CollectionTag)}
                    className="w-full h-11 px-space-md pr-10 rounded bg-surface-container-low text-on-surface font-body-md text-body-md appearance-none focus:outline-none focus:ring-1 focus:ring-primary shadow-inner"
                  >
                    {collections.map((c) => (
                      <option key={c.category} value={c.category}>
                        {c.seasonBadge} ({c.title})
                      </option>
                    ))}
                  </select>
                  <span className="material-symbols-outlined absolute right-3 pointer-events-none text-outline text-[20px]">
                    expand_more
                  </span>
                </div>
                {addingCollection && (
                  <div className="flex flex-col gap-space-xs p-space-sm rounded bg-surface-container-low">
                    <input
                      type="text"
                      value={newCollectionTitle}
                      onChange={(e) => setNewCollectionTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddCollection();
                        }
                      }}
                      placeholder="Tên bộ sưu tập, VD: Summer Breeze"
                      maxLength={100}
                      className="w-full h-10 px-space-md rounded bg-surface-container-lowest text-on-surface font-body-md text-body-md focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    <div className="flex items-center gap-space-xs">
                      <input
                        type="text"
                        value={newCollectionSeason}
                        onChange={(e) => setNewCollectionSeason(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddCollection();
                          }
                        }}
                        placeholder="Mùa, VD: Xuân Hè 2026"
                        maxLength={100}
                        className="flex-1 h-10 px-space-md rounded bg-surface-container-lowest text-on-surface font-body-sm text-body-sm focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                      <button
                        type="button"
                        onClick={handleAddCollection}
                        className="h-10 px-space-md rounded bg-primary text-on-primary font-label-md text-label-md hover:bg-primary-container"
                      >
                        Thêm
                      </button>
                    </div>
                  </div>
                )}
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
                    Hiển thị ở trang Hàng Mới Về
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
            </div>
          </section>
        </div>
      </form>
    </div>
  );
};
