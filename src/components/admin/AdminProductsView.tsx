import React, { useMemo, useState } from "react";
import { useStore } from "../../context/StoreContext";
import { Product, ProductCategoryKey } from "../../types";
import { SafeImage } from "../common/SafeImage";

export const AdminProductsView: React.FC = () => {
  const { products, updateProduct, deleteProducts, navigate, showToast, searchQuery } = useStore();

  const [localSearch, setLocalSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [sortField, setSortField] = useState<"price" | "stock" | null>(null);
  const [sortAsc, setSortAsc] = useState(true);

  const [selectedIds, setSelectedIds] = useState<string[]>(["P01", "P02", "P03"]);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editStock, setEditStock] = useState("");

  const [deleteTargetIds, setDeleteTargetIds] = useState<string[] | null>(null);

  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();

  const filteredProducts = useMemo(() => {
    let list = products.filter((p) => {
      if (combinedQuery) {
        const match =
          p.name.toLowerCase().includes(combinedQuery) ||
          p.sku.toLowerCase().includes(combinedQuery) ||
          p.material.toLowerCase().includes(combinedQuery);
        if (!match) return false;
      }
      if (categoryFilter && p.category !== categoryFilter) {
        if (categoryFilter === "phu-kien" && !["phu-kien", "kinh-mat", "tui-xach"].includes(p.category)) {
          return false;
        } else if (categoryFilter !== "phu-kien") {
          return false;
        }
      }
      if (statusFilter === "active" && (!p.active || p.stock === 0)) return false;
      if (statusFilter === "out_of_stock" && p.stock > 0) return false;
      if (statusFilter === "draft" && p.active) return false;
      return true;
    });

    if (sortField) {
      list = [...list].sort((a, b) =>
        sortAsc ? a[sortField] - b[sortField] : b[sortField] - a[sortField]
      );
    }
    return list;
  }, [products, combinedQuery, categoryFilter, statusFilter, sortField, sortAsc]);

  const outOfStockCount = products.filter((p) => p.stock === 0).length;

  const allVisibleSelected =
    filteredProducts.length > 0 && filteredProducts.every((p) => selectedIds.includes(p.id));

  const toggleAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredProducts.map((p) => p.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSort = (field: "price" | "stock") => {
    if (sortField === field) {
      setSortAsc((p) => !p);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const openQuickEdit = (p: Product) => {
    setEditingProduct(p);
    setEditName(p.name);
    setEditPrice(String(p.price));
    setEditStock(String(p.stock));
  };

  const saveQuickEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const priceNum = Number(editPrice.replace(/\D/g, "")) || editingProduct.price;
    const stockNum = Math.max(0, Number(editStock) || 0);
    updateProduct(editingProduct.id, {
      name: editName.trim() || editingProduct.name,
      price: priceNum,
      stock: stockNum,
    });
    setEditingProduct(null);
  };

  const handleBatchToggleActive = () => {
    selectedIds.forEach((id) => {
      const target = products.find((p) => p.id === id);
      if (target) updateProduct(id, { active: !target.active });
    });
    showToast(`Đã cập nhật trạng thái cho ${selectedIds.length} sản phẩm.`, "success");
  };

  const handleExportCSV = () => {
    const headers = ["SKU", "TenSanPham", "DanhMuc", "GiaBan", "TonKho", "TrangThai"];
    const rows = filteredProducts.map((p) => [
      p.sku,
      `"${p.name}"`,
      `"${p.categoryLabel}"`,
      p.price,
      p.stock,
      p.active ? "DangBan" : "TamAn",
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "km-fashion-products.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Đã xuất danh sách sản phẩm (.csv).", "success");
  };

  const categoryOptions: Array<{ value: ProductCategoryKey | ""; label: string }> = [
    { value: "", label: "Tất cả danh mục" },
    { value: "ao-blazer", label: "Áo sơ mi & Blazer" },
    { value: "quan-tay", label: "Quần tây may đo" },
    { value: "vay-dam", label: "Váy & Đầm lụa" },
    { value: "trang-suc", label: "Trang sức thủ công" },
    { value: "phu-kien", label: "Kính mắt & Túi xách" },
  ];

  return (
    <div className="flex flex-col w-full pb-space-xl">
      {/* Header Title & Stats */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-sm mb-space-lg">
        <div className="flex flex-col">
          <div className="flex items-center gap-space-xs font-caption text-caption text-on-surface-variant uppercase tracking-widest">
            <span>Kho Atelier</span>
            <span>•</span>
            <span className="text-primary font-semibold">Bộ sưu tập 2025</span>
          </div>
          <h1 className="font-headline-md text-headline-md text-on-surface font-semibold tracking-tight mt-0.5">
            Quản lý sản phẩm thời trang
          </h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
            Quản trị danh mục trang phục Haute Couture &amp; Ready-to-wear, điều phối tồn kho và kiểm soát giá niêm yết.
          </p>
        </div>

        <div className="flex items-center gap-space-sm bg-surface-container-low p-space-xs rounded-xl self-start md:self-auto">
          <div className="flex items-center gap-space-xs px-space-sm py-1 bg-surface-container-lowest rounded-lg shadow-sm">
            <span className="w-2 h-2 rounded-full bg-primary" />
            <span className="font-label-sm text-label-sm text-on-surface">
              Tổng: <strong className="font-bold text-primary">{products.length} SKU</strong>
            </span>
          </div>
          <div className="flex items-center gap-space-xs px-space-sm py-1 bg-surface-container-lowest rounded-lg shadow-sm">
            <span className="w-2 h-2 rounded-full bg-secondary" />
            <span className="font-label-sm text-label-sm text-on-surface">
              Hết hàng: <strong className="font-bold text-error">{outOfStockCount} mã</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm mb-space-md border border-outline-variant/15">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-space-md">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-space-sm flex-1">
            <div className="relative flex items-center">
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Tìm áo blazer, đầm lụa, SKU..."
                className="w-full h-10 pl-9 pr-8 bg-surface-container-low rounded-lg text-on-surface font-body-sm text-body-sm placeholder:text-outline focus:outline-none focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary transition-all"
              />
              <span className="material-symbols-outlined absolute left-2.5 text-[18px] text-on-surface-variant pointer-events-none">
                search
              </span>
              {localSearch && (
                <button
                  type="button"
                  onClick={() => setLocalSearch("")}
                  className="absolute right-2.5 text-on-surface-variant hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              )}
            </div>

            <div className="relative">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full h-10 pl-3 pr-8 bg-surface-container-low rounded-lg text-on-surface font-body-sm text-body-sm appearance-none focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              >
                {categoryOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <span className="material-symbols-outlined absolute right-2.5 top-2.5 text-[18px] text-on-surface-variant pointer-events-none">
                expand_more
              </span>
            </div>

            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full h-10 pl-3 pr-8 bg-surface-container-low rounded-lg text-on-surface font-body-sm text-body-sm appearance-none focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="active">Đang bán trên sàn</option>
                <option value="out_of_stock">Cảnh báo: Hết hàng</option>
                <option value="draft">Tạm ẩn nội bộ</option>
              </select>
              <span className="material-symbols-outlined absolute right-2.5 top-2.5 text-[18px] text-on-surface-variant pointer-events-none">
                expand_more
              </span>
            </div>
          </div>

          <div className="flex items-center gap-space-xs sm:gap-space-sm flex-wrap self-end lg:self-center">
            <button
              type="button"
              onClick={handleExportCSV}
              className="h-10 px-space-md rounded-lg bg-surface-container-low text-on-surface hover:bg-surface-container-high transition-colors flex items-center gap-1.5 font-label-md text-label-md font-medium"
            >
              <span className="material-symbols-outlined text-[18px]">file_download</span>
              <span>Xuất danh sách</span>
            </button>
            <button
              type="button"
              onClick={() => navigate("admin-add-product")}
              className="h-10 px-space-md rounded-lg bg-primary text-on-primary hover:bg-primary-container transition-all flex items-center gap-1.5 font-label-md text-label-md font-medium shadow-sm"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              <span>Thêm sản phẩm mới</span>
            </button>
          </div>
        </div>
      </div>

      {/* Batch Action Bar */}
      {selectedIds.length > 0 && (
        <div className="transition-all duration-300 mb-space-md">
          <div className="bg-primary/10 rounded-xl px-space-md py-2.5 flex flex-wrap items-center justify-between gap-space-sm border border-primary/20">
            <div className="flex items-center gap-space-sm">
              <span className="material-symbols-outlined text-primary text-[20px]">check_circle</span>
              <span className="font-body-sm text-body-sm text-on-surface">
                Đã chọn <strong className="text-primary font-bold">{selectedIds.length}</strong> trên{" "}
                {filteredProducts.length} sản phẩm trong danh sách
              </span>
            </div>
            <div className="flex items-center gap-space-xs flex-wrap">
              <button
                type="button"
                onClick={handleBatchToggleActive}
                className="px-space-sm py-1 bg-surface-container-lowest hover:bg-surface-container rounded-lg text-on-surface font-label-sm text-label-sm flex items-center gap-1 transition-colors shadow-xs"
              >
                <span className="material-symbols-outlined text-[16px] text-primary">
                  swap_horiz
                </span>
                <span>Cập nhật trạng thái</span>
              </button>
              <button
                type="button"
                onClick={() => setDeleteTargetIds(selectedIds)}
                className="px-space-sm py-1 bg-error/10 hover:bg-error/20 text-error rounded-lg font-label-sm text-label-sm flex items-center gap-1 transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">delete_sweep</span>
                <span>Xóa các mục đã chọn</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="px-space-sm py-1 text-on-surface-variant hover:text-on-surface font-label-sm text-label-sm ml-1 underline underline-offset-4"
              >
                Bỏ chọn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Data Table */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden border border-outline-variant/15">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low text-on-surface font-label-sm text-label-sm uppercase tracking-wider select-none">
                <th className="py-3 px-4 w-12 text-center">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleAllVisible}
                    className="w-4 h-4 rounded text-primary focus:ring-0 accent-primary cursor-pointer"
                  />
                </th>
                <th className="py-3 px-4 font-semibold min-w-[260px]">Sản phẩm &amp; Mã SKU</th>
                <th className="py-3 px-4 font-semibold min-w-[140px]">Danh mục</th>
                <th
                  onClick={() => handleSort("price")}
                  className="py-3 px-4 font-semibold text-right min-w-[140px] cursor-pointer group"
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>Giá bán niêm yết</span>
                    <span className="material-symbols-outlined text-[16px] text-on-surface-variant group-hover:text-primary">
                      swap_vert
                    </span>
                  </div>
                </th>
                <th
                  onClick={() => handleSort("stock")}
                  className="py-3 px-4 font-semibold min-w-[150px] cursor-pointer group"
                >
                  <div className="flex items-center gap-1">
                    <span>Kho tồn</span>
                    <span className="material-symbols-outlined text-[16px] text-on-surface-variant group-hover:text-primary">
                      unfold_more
                    </span>
                  </div>
                </th>
                <th className="py-3 px-4 font-semibold text-center min-w-[110px]">Nhãn Atelier</th>
                <th className="py-3 px-4 font-semibold text-center min-w-[130px]">Trạng thái</th>
                <th className="py-3 px-4 font-semibold text-right min-w-[110px]">Thao tác</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-surface-container font-body-sm text-body-sm text-on-surface">
              {filteredProducts.map((p) => {
                const isSelected = selectedIds.includes(p.id);
                const stockPct = Math.min(100, Math.round((p.stock / (p.maxStock || 60)) * 100));
                const stockLabel =
                  p.stock === 0 ? "Cháy hàng" : p.stock <= 15 ? "Ít hàng" : "Ổn định";

                return (
                  <tr
                    key={p.id}
                    className={`transition-colors group ${
                      isSelected ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-surface-container-low"
                    }`}
                  >
                    <td className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOne(p.id)}
                        className="w-4 h-4 rounded text-primary accent-primary cursor-pointer"
                      />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-space-sm">
                        <SafeImage
                          src={p.image}
                          alt={p.name}
                          className="w-12 h-12 rounded-lg object-cover bg-surface-container shrink-0 shadow-xs"
                        />
                        <div className="flex flex-col min-w-0">
                          <span className="font-title-md text-body-md text-on-surface font-medium truncate group-hover:text-primary transition-colors max-w-[240px]">
                            {p.name}
                          </span>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="px-1.5 py-0.5 bg-surface-container font-caption text-caption uppercase tracking-wider rounded text-on-surface-variant">
                              SKU: {p.sku}
                            </span>
                            <span className="text-outline text-[11px] truncate max-w-[120px]">
                              • {p.material}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-label-sm font-medium bg-surface-container text-on-surface-variant">
                        {p.categoryLabel}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      <div className="flex flex-col items-end">
                        <span className="font-semibold text-on-surface">
                          {p.price.toLocaleString("vi-VN")} ₫
                        </span>
                        {p.originalPrice && (
                          <span className="line-through text-outline font-caption text-caption">
                            {p.originalPrice.toLocaleString("vi-VN")} ₫
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-col gap-1 w-28">
                        <div className="flex justify-between items-center font-caption text-caption">
                          <span
                            className={`font-medium ${
                              p.stock === 0 ? "text-error font-semibold" : "text-on-surface"
                            }`}
                          >
                            {p.stock} chiếc
                          </span>
                          <span
                            className={
                              p.stock === 0
                                ? "text-error"
                                : p.stock <= 15
                                ? "text-secondary font-medium"
                                : "text-on-surface-variant"
                            }
                          >
                            {stockLabel}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-surface-container rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              p.stock === 0
                                ? "bg-error"
                                : p.stock <= 15
                                ? "bg-secondary"
                                : "bg-primary"
                            }`}
                            style={{ width: `${stockPct}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wider ${
                          p.badge === "MỚI"
                            ? "bg-primary-fixed-dim/40 text-primary"
                            : p.badge === "BÁN CHẠY"
                            ? "bg-secondary-fixed/50 text-secondary"
                            : "bg-surface-container-high text-on-surface-variant"
                        }`}
                      >
                        {p.badge || "TIÊU CHUẨN"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      {p.stock === 0 ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-caption font-medium bg-error/10 text-error">
                          Hết hàng
                        </span>
                      ) : (
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={p.active}
                            onChange={() => updateProduct(p.id, { active: !p.active })}
                            className="sr-only peer"
                          />
                          <div className="w-9 h-5 bg-surface-container-highest rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-surface-container-lowest after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary" />
                          <span
                            className={`ml-2 font-caption text-caption font-medium ${
                              p.active ? "text-primary" : "text-outline"
                            }`}
                          >
                            {p.active ? "Đang bán" : "Tạm ẩn"}
                          </span>
                        </label>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openQuickEdit(p)}
                          title="Chỉnh sửa nhanh"
                          className="p-1.5 text-on-surface-variant hover:text-primary hover:bg-surface-container rounded-lg transition-colors"
                        >
                          <span className="material-symbols-outlined text-[18px]">edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTargetIds([p.id])}
                          title="Xóa"
                          className="p-1.5 text-on-surface-variant hover:text-error hover:bg-error-container/30 rounded-lg transition-colors"
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Edit Modal */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-[100] bg-on-surface/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingProduct(null)}
        >
          <form
            onSubmit={saveQuickEdit}
            onClick={(e) => e.stopPropagation()}
            className="bg-surface-container-lowest rounded-xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-outline-variant/30"
          >
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
              <div>
                <span className="font-caption text-caption uppercase text-secondary">
                  SKU: {editingProduct.sku}
                </span>
                <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
                  Chỉnh sửa nhanh sản phẩm
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1 rounded-full hover:bg-surface-container text-outline"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="font-label-md text-label-md font-medium text-on-surface">
                  Tên sản phẩm
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low text-body-md text-on-surface focus:ring-1 focus:ring-primary outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-label-md text-label-md font-medium text-on-surface">
                    Giá bán (VNĐ)
                  </label>
                  <input
                    type="number"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-low text-body-md text-on-surface focus:ring-1 focus:ring-primary outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-label-md text-label-md font-medium text-on-surface">
                    Số lượng tồn kho
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editStock}
                    onChange={(e) => setEditStock(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-low text-body-md text-on-surface focus:ring-1 focus:ring-primary outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold"
              >
                Lưu cập nhật
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTargetIds && (
        <div
          className="fixed inset-0 z-[100] bg-on-surface/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDeleteTargetIds(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-surface-container-lowest rounded-xl shadow-2xl max-w-sm w-full p-6 space-y-4 border border-outline-variant/30"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-error-container text-error flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">warning</span>
              </div>
              <div>
                <h4 className="font-title-md text-title-md font-semibold text-on-surface">
                  Xác nhận xóa {deleteTargetIds.length} sản phẩm?
                </h4>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Hành động này sẽ gỡ thiết kế khỏi danh sách quản trị và gian hàng trực tuyến.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTargetIds(null)}
                className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteProducts(deleteTargetIds);
                  setSelectedIds((prev) => prev.filter((id) => !deleteTargetIds.includes(id)));
                  setDeleteTargetIds(null);
                }}
                className="px-4 py-2 rounded-lg bg-error text-on-error font-label-md text-label-md hover:opacity-90"
              >
                Xác nhận xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
