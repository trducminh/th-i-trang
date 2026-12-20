import React, { useMemo, useState } from "react";
import { useStore } from "../../context/StoreContext";
import type { ApiError, NewProductInput } from "../../api";
import type { CategoryOption, ProductColorOption, ProductVariant } from "../../types";

const COLUMNS = [
  { key: "sku", label: "SKU" },
  { key: "name", label: "Tên *" },
  { key: "category", label: "Danh mục *" },
  { key: "brand", label: "Thương hiệu" },
  { key: "price", label: "Giá bán *" },
  { key: "originalPrice", label: "Giá gốc" },
  { key: "sizes", label: "Size" },
  { key: "colors", label: "Màu" },
  { key: "stock", label: "Tồn kho" },
  { key: "image", label: "Ảnh chính *" },
  { key: "material", label: "Chất liệu" },
  { key: "description", label: "Mô tả" },
  { key: "isNew", label: "Mới" },
  { key: "active", label: "Đang bán" },
] as const;
type ColKey = (typeof COLUMNS)[number]["key"];
type RawRow = Record<ColKey, string>;

const MAX_ROWS = 200;
const DEFAULT_HEX = "#2f5d50";

export function parseDelimited(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const firstLine = src.split(/\r?\n/, 1)[0] || "";
  const delim = ["\t", ";", ","].reduce((best, d) =>
    firstLine.split(d).length > firstLine.split(best).length ? d : best
  );
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === delim) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

const emptyRow = (): RawRow => Object.fromEntries(COLUMNS.map((c) => [c.key, ""])) as RawRow;
const list = (s: string) => s.split("|").map((x) => x.trim()).filter(Boolean);
const num = (s: string) => Number(s.replace(/[^\d]/g, ""));
const yes = (s: string, fallback: boolean) =>
  s.trim() === "" ? fallback : /^(1|x|true|yes|có|co)$/i.test(s.trim());

function findCategory(cats: CategoryOption[], v: string) {
  const t = v.trim().toLowerCase();
  return cats.find((c) => c.key.toLowerCase() === t || c.label.toLowerCase() === t);
}

const sizesOf = (r: RawRow) => (list(r.sizes).length ? list(r.sizes) : ["Standard"]);
const colorNamesOf = (r: RawRow) => {
  const names = list(r.colors);
  return names.length ? names : ["Mặc định"];
};

/** stock dạng "S/Đen:6|M/Trắng:4" -> tồn kho từng biến thể, biến thể không ghi bằng 0. */
function parseVariantStock(r: RawRow): { variants: ProductVariant[]; errors: string[] } {
  const sizes = sizesOf(r);
  const colors = colorNamesOf(r);
  const find = (arr: string[], v: string) => arr.find((x) => x.toLowerCase() === v.trim().toLowerCase());
  const qty = new Map<string, number>();
  const errors: string[] = [];
  for (const part of list(r.stock)) {
    const m = part.match(/^([^/]+)\/(.+):\s*(\d+)$/);
    if (!m) {
      errors.push(`Tồn kho "${part}" sai dạng size/màu:số (vd S/Đen:6)`);
      continue;
    }
    const size = find(sizes, m[1]);
    const color = find(colors, m[2]);
    if (!size) errors.push(`Size "${m[1].trim()}" không có trong cột sizes`);
    if (!color) errors.push(`Màu "${m[2].trim()}" không có trong cột colors`);
    if (!size || !color) continue;
    const key = `${size}/${color}`;
    if (qty.has(key)) errors.push(`Tồn kho "${key}" ghi 2 lần`);
    qty.set(key, Number(m[3]));
  }
  const variants = sizes.flatMap((size) => colors.map((color) => ({ size, color, stock: qty.get(`${size}/${color}`) ?? 0 })));
  return { variants, errors };
}

function rowErrors(r: RawRow, cats: CategoryOption[]): string[] {
  const errs: string[] = [];
  if (!r.name.trim()) errs.push("Thiếu tên");
  if (!(num(r.price) > 0)) errs.push("Giá bán không hợp lệ");
  if (r.originalPrice.trim() && !(num(r.originalPrice) > 0)) errs.push("Giá gốc không hợp lệ");
  if (!r.category.trim()) errs.push("Thiếu danh mục");
  else if (!findCategory(cats, r.category)) errs.push(`Không có danh mục "${r.category.trim()}"`);
  if (!/^https?:\/\//i.test(r.image.trim()) && !r.image.trim().startsWith("/")) errs.push("Ảnh chính phải là URL");
  errs.push(...parseVariantStock(r).errors);
  return errs;
}

function toInput(r: RawRow, cats: CategoryOption[]): NewProductInput {
  const meta = findCategory(cats, r.category)!;
  const price = num(r.price);
  const orig = num(r.originalPrice);
  const hasDiscount = orig > price;
  const isNew = yes(r.isNew, false);
  const colors: ProductColorOption[] = list(r.colors).map((name) => ({ name, hex: DEFAULT_HEX }));
  const image = r.image.trim();
  const { variants } = parseVariantStock(r);
  const stock = variants.reduce((sum, v) => sum + v.stock, 0);
  return {
    sku: r.sku.trim() || undefined,
    name: r.name.trim(),
    brand: r.brand.trim() || "K&M Fashion",
    category: meta.key,
    categoryLabel: meta.label,
    filterGroup: meta.group,
    collectionTag: "capsule",
    price,
    originalPrice: hasDiscount ? orig : undefined,
    discountBadge: hasDiscount ? `-${Math.round(((orig - price) / orig) * 100)}%` : undefined,
    badge: isNew ? "MỚI" : "TIÊU CHUẨN",
    isNew,
    isBestseller: false,
    bestsellerTab: meta.group === "phu-kien" ? "accessories" : "women",
    stock,
    maxStock: Math.max(50, stock),
    variants,
    material: r.material.trim() || "Chất liệu tự nhiên Atelier",
    description: r.description.trim(),
    image,
    gallery: [image],
    sizes: list(r.sizes),
    colors,
    active: yes(r.active, true),
  };
}

export const AdminBulkImport: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { categories, addProducts, navigate, showToast } = useStore();
  const [rows, setRows] = useState<RawRow[]>([]);
  const [serverErrors, setServerErrors] = useState<Record<number, string[]>>({});
  const [saving, setSaving] = useState(false);

  const errors = useMemo(() => rows.map((r) => rowErrors(r, categories)), [rows, categories]);
  const invalidCount = errors.filter((e, i) => e.length || serverErrors[i]?.length).length;

  const loadText = (text: string) => {
    const table = parseDelimited(text);
    if (table.length < 2) {
      showToast("Không đọc được dữ liệu: cần dòng tiêu đề và ít nhất 1 dòng sản phẩm.", "warning");
      return;
    }
    const header = table[0].map((h) => h.trim().toLowerCase());
    const idx = Object.fromEntries(COLUMNS.map((c) => [c.key, header.indexOf(c.key.toLowerCase())])) as Record<ColKey, number>;
    if (idx.name < 0 || idx.price < 0) {
      showToast('Thiếu cột "name" hoặc "price".', "warning");
      return;
    }
    const body = table.slice(1);
    if (body.length > MAX_ROWS) showToast(`Chỉ lấy ${MAX_ROWS} dòng đầu tiên.`, "warning");
    setRows(
      body.slice(0, MAX_ROWS).map((cells) => {
        const r = emptyRow();
        for (const c of COLUMNS) if (idx[c.key] >= 0) r[c.key] = (cells[idx[c.key]] ?? "").trim();
        return r;
      })
    );
    setServerErrors({});
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/\.(csv|tsv|txt)$/i.test(file.name)) {
      showToast("Chỉ hỗ trợ file .csv. Với Excel: chọn Lưu thành CSV UTF-8.", "warning");
      return;
    }
    file.text().then(loadText);
  };

  const updateCell = (i: number, key: ColKey, value: string) => {
    setRows((prev) => prev.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
    setServerErrors((prev) => {
      if (!prev[i]) return prev;
      const next = { ...prev };
      delete next[i];
      return next;
    });
  };

  const removeRow = (i: number) => {
    setRows((prev) => prev.filter((_, j) => j !== i));
    setServerErrors({});
  };

  const handleImport = async () => {
    if (rows.length === 0 || invalidCount > 0) return;
    setSaving(true);
    try {
      await addProducts(rows.map((r) => toInput(r, categories)));
      navigate("admin-products");
    } catch (err) {
      const e = err as ApiError;
      const map: Record<number, string[]> = {};
      for (const x of e.errors || []) (map[x.row - 1] ||= []).push(x.message);
      setServerErrors(map);
      showToast(e.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col w-full pb-space-xl gap-space-lg">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-space-xs">
          <div className="flex items-center gap-space-xs text-on-surface-variant font-caption text-caption tracking-wider uppercase">
            <span>K&amp;M Admin Portal</span>
            <span>/</span>
            <span>Sản phẩm</span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">Thêm Nhiều Sản Phẩm</h1>
        </div>
        <div className="flex items-center gap-space-sm">
          <button
            type="button"
            onClick={onBack}
            className="px-space-lg py-2.5 rounded text-on-surface hover:bg-surface-container-high font-label-md text-label-md"
          >
            Thêm từng sản phẩm
          </button>
          <button
            type="button"
            onClick={handleImport}
            disabled={saving || rows.length === 0 || invalidCount > 0}
            className="inline-flex items-center gap-space-xs px-space-lg py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container shadow-sm font-label-md text-label-md font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-[18px]">upload</span>
            <span>{saving ? "Đang nhập..." : `Nhập ${rows.length} sản phẩm`}</span>
          </button>
        </div>
      </div>

      <section className="bg-surface-container-lowest rounded-lg p-space-xl shadow-sm border border-outline-variant/15 flex flex-col gap-space-md">
        <div className="flex flex-wrap items-center gap-space-sm">
          <label className="inline-flex items-center gap-space-xs px-space-md py-2 rounded bg-secondary-container text-on-secondary-container cursor-pointer font-label-md text-label-md">
            <span className="material-symbols-outlined text-[18px]">upload_file</span>
            Chọn file CSV
            <input type="file" accept=".csv,.tsv,.txt,text/csv" onChange={handleFile} className="hidden" data-testid="bulk-file" />
          </label>
          <span className="font-caption text-caption text-on-surface-variant">
            Tối đa {MAX_ROWS} dòng. Nhiều giá trị ngăn bằng dấu | (vd: S|M|L, Đen|Trắng). Tồn kho từng biến thể: S/Đen:6|M/Đen:4.
          </span>
        </div>
      </section>

      {rows.length > 0 && (
        <section className="bg-surface-container-lowest rounded-lg shadow-sm border border-outline-variant/15 overflow-hidden">
          <div className="flex items-center justify-between px-space-xl py-space-md bg-surface-container-low/50">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">Xem trước ({rows.length} dòng)</h2>
            <span className={`font-label-md text-label-md ${invalidCount ? "text-error" : "text-primary"}`}>
              {invalidCount ? `${invalidCount} dòng có lỗi - sửa trực tiếp trong bảng` : "Tất cả hợp lệ"}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="text-xs w-max min-w-full">
              <thead>
                <tr className="text-left text-on-surface-variant uppercase tracking-wider">
                  <th className="px-2 py-2">#</th>
                  {COLUMNS.map((c) => (
                    <th key={c.key} className="px-2 py-2 whitespace-nowrap">{c.label}</th>
                  ))}
                  <th className="px-2 py-2">Lỗi</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const errs = [...errors[i], ...(serverErrors[i] || [])];
                  return (
                    <tr key={i} className={`border-t border-outline-variant/15 ${errs.length ? "bg-error-container/30" : ""}`} data-testid="bulk-row">
                      <td className="px-2 py-1 text-on-surface-variant">{i + 1}</td>
                      {COLUMNS.map((c) => (
                        <td key={c.key} className="px-1 py-1">
                          <input
                            value={r[c.key]}
                            onChange={(e) => updateCell(i, c.key, e.target.value)}
                            className={`px-2 py-1 rounded bg-surface-container-low focus:outline-none focus:ring-1 focus:ring-primary ${
                              c.key === "name" || c.key === "image" || c.key === "description" ? "w-48" : "w-24"
                            }`}
                          />
                        </td>
                      ))}
                      <td className="px-2 py-1 text-error whitespace-nowrap">{errs.join("; ")}</td>
                      <td className="px-2 py-1">
                        <button type="button" onClick={() => removeRow(i)} aria-label={`Xóa dòng ${i + 1}`} className="text-on-surface-variant hover:text-error">
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
