import React, { useEffect, useState } from "react";
import { useStore } from "../../context/StoreContext";
import { api } from "../../api";
import type { AdminCoupon } from "../../types";
import { formatVND } from "../../utils/format";

const EMPTY = { code: "", description: "", type: "percent", value: "10", minOrder: "0", maxDiscount: "", usageLimit: "", endsAt: "" };

export const AdminCouponsView: React.FC = () => {
  const { showToast, reloadData } = useStore();
  const [list, setList] = useState<AdminCoupon[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const isAmount = form.type === "amount";

  const fail = (err: unknown) => showToast(err instanceof Error ? err.message : "Có lỗi xảy ra.", "error");

  useEffect(() => {
    api.adminCoupons().then(setList).catch(fail);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const c = await api.createCoupon({
        code: form.code,
        description: form.description,
        type: isAmount ? "amount" : "percent",
        ...(isAmount ? { amount: Number(form.value) } : { percent: Number(form.value) }),
        minOrder: Number(form.minOrder) || 0,
        maxDiscount: !isAmount && form.maxDiscount ? Number(form.maxDiscount) : null,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
        endsAt: form.endsAt || null,
      });
      setList((prev) => [c, ...prev]);
      setForm(EMPTY);
      showToast(`Đã tạo mã ${c.code}.`, "success");
      reloadData();
    } catch (err) {
      fail(err);
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (c: AdminCoupon) => {
    try {
      const u = await api.updateCoupon(c.id, { active: !c.active });
      setList((prev) => prev.map((x) => (x.id === c.id ? u : x)));
      reloadData();
    } catch (err) {
      fail(err);
    }
  };

  const remove = async (c: AdminCoupon) => {
    if (!window.confirm(`Xóa mã ${c.code}?`)) return;
    try {
      const r = await api.deleteCoupon(c.id);
      setList((prev) => (r.softDeleted ? prev.map((x) => (x.id === c.id ? { ...x, active: false } : x)) : prev.filter((x) => x.id !== c.id)));
      showToast(r.softDeleted ? `Mã ${c.code} đã dùng trong đơn nên chỉ được tắt.` : `Đã xóa mã ${c.code}.`, "success");
      reloadData();
    } catch (err) {
      fail(err);
    }
  };

  const input = "w-full h-10 px-2 rounded border border-outline-variant bg-surface-container-low text-body-sm";

  return (
    <div className="space-y-6">
      <h1 className="font-headline-md text-headline-md text-on-surface font-semibold">Mã giảm giá</h1>

      <form onSubmit={create} className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/20">
        <label className="text-caption text-on-surface-variant space-y-1">
          <span>Mã *</span>
          <input required value={form.code} onChange={set("code")} placeholder="VD: TET2027" className={`${input} uppercase`} />
        </label>
        <label className="text-caption text-on-surface-variant space-y-1">
          <span>Loại giảm</span>
          <select
            value={form.type}
            onChange={(e) => setForm((f) => ({ ...f, type: e.target.value, value: e.target.value === "amount" ? "50000" : "10" }))}
            className={input}
          >
            <option value="percent">Theo phần trăm (%)</option>
            <option value="amount">Theo số tiền (đ)</option>
          </select>
        </label>
        <label className="text-caption text-on-surface-variant space-y-1">
          <span>{isAmount ? "Số tiền giảm (đ) *" : "Giảm (%) *"}</span>
          <input
            required
            type="number"
            min={isAmount ? 1000 : 1}
            max={isAmount ? 100000000 : 100}
            step={isAmount ? 1000 : 1}
            value={form.value}
            onChange={set("value")}
            className={input}
          />
        </label>
        <label className="text-caption text-on-surface-variant space-y-1">
          <span>Đơn tối thiểu (đ)</span>
          <input type="number" min={0} step={1000} value={form.minOrder} onChange={set("minOrder")} className={input} />
        </label>
        <label className="text-caption text-on-surface-variant space-y-1">
          <span>Giảm tối đa (đ)</span>
          <input type="number" min={0} step={1000} disabled={isAmount} value={isAmount ? "" : form.maxDiscount} onChange={set("maxDiscount")} placeholder="Không giới hạn" className={input} />
        </label>
        <label className="text-caption text-on-surface-variant space-y-1">
          <span>Số lượt dùng</span>
          <input type="number" min={1} value={form.usageLimit} onChange={set("usageLimit")} placeholder="Không giới hạn" className={input} />
        </label>
        <label className="text-caption text-on-surface-variant space-y-1">
          <span>Hạn dùng</span>
          <input type="date" value={form.endsAt} onChange={set("endsAt")} className={input} />
        </label>
        <label className="text-caption text-on-surface-variant space-y-1 col-span-2 md:col-span-1">
          <span>Mô tả</span>
          <input value={form.description} onChange={set("description")} className={input} />
        </label>
        <div className="flex items-end">
          <button type="submit" disabled={saving} className="w-full h-10 rounded bg-primary text-on-primary text-label-md font-semibold disabled:opacity-50">
            {saving ? "Đang lưu…" : "Tạo mã"}
          </button>
        </div>
      </form>

      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/20 overflow-x-auto">
        <table className="w-full text-body-sm">
          <thead className="bg-surface-container-low text-on-surface-variant text-left">
            <tr>
              <th className="px-4 py-3">Mã</th>
              <th className="px-4 py-3">Giảm</th>
              <th className="px-4 py-3">Điều kiện</th>
              <th className="px-4 py-3">Đã dùng</th>
              <th className="px-4 py-3">Hạn dùng</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/15">
            {list.map((c) => {
              const expired = !!c.endsAt && c.endsAt < new Date().toISOString().slice(0, 10);
              return (
                <tr key={c.id}>
                  <td className="px-4 py-3">
                    <div className="font-mono font-bold text-primary">{c.code}</div>
                    <div className="text-caption text-outline">{c.description}</div>
                  </td>
                  <td className="px-4 py-3">
                    {c.type === "amount" ? formatVND(c.amount) : `${c.percent}%`}{c.maxDiscount !== null && <div className="text-caption text-outline">tối đa {formatVND(c.maxDiscount)}</div>}
                  </td>
                  <td className="px-4 py-3">{c.minOrder ? `Từ ${formatVND(c.minOrder)}` : "Mọi đơn"}</td>
                  <td className="px-4 py-3 tabular-nums">{c.used}{c.usageLimit !== null ? ` / ${c.usageLimit}` : ""}</td>
                  <td className="px-4 py-3">{c.endsAt || "Không thời hạn"}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-caption font-semibold ${c.active && !expired ? "bg-emerald-100 text-emerald-800" : "bg-surface-container text-outline"}`}>
                      {!c.active ? "Đã tắt" : expired ? "Hết hạn" : "Đang chạy"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                    <button type="button" onClick={() => toggle(c)} className="text-primary text-caption font-semibold hover:underline">
                      {c.active ? "Tắt" : "Bật"}
                    </button>
                    <button type="button" onClick={() => remove(c)} className="text-error text-caption font-semibold hover:underline">
                      Xóa
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
