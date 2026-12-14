import React, { useEffect, useState } from "react";
import { useStore } from "../../context/StoreContext";
import { api } from "../../api";
import type { Product, ProductReview } from "../../types";

export const ProductReviews: React.FC<{ product: Product; listClassName?: string }> = ({ product, listClassName = "" }) => {
  const { customer, customerOrders, openAuthModal, setProductInList, showToast } = useStore();
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const hasBought = customerOrders.some(
    (o) => o.status === "Hoàn thành" && o.items.some((i) => i.productId === product.id)
  );

  useEffect(() => {
    let stale = false;
    setReviews([]);
    setText("");
    setRating(5);
    api
      .getReviews(product.id)
      .then((list) => !stale && setReviews(list))
      .catch(() => undefined);
    return () => {
      stale = true;
    };
  }, [product.id]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim().length < 5) {
      showToast("Nội dung đánh giá cần tối thiểu 5 ký tự.", "warning");
      return;
    }
    setSending(true);
    try {
      const { product: updated } = await api.addReview(product.id, rating, text.trim());
      setProductInList(updated);
      setReviews(await api.getReviews(product.id));
      setText("");
      showToast("Cảm ơn quý khách đã đánh giá sản phẩm!", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Không gửi được đánh giá.", "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="pt-3 border-t border-outline-variant/30 space-y-2">
      <h4 className="font-label-md text-label-md font-semibold text-on-surface">
        Đánh giá ({product.reviewCount}) • {product.rating.toFixed(1)}/5 ★
      </h4>
      {customer && !hasBought ? (
        <p className="text-caption text-on-surface-variant">Chỉ khách đã mua và nhận sản phẩm này mới được đánh giá.</p>
      ) : customer ? (
        <form onSubmit={submit} className="space-y-1.5">
          <div className="flex gap-1" role="radiogroup" aria-label="Số sao">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={n === rating}
                aria-label={`${n} sao`}
                onClick={() => setRating(n)}
                className={`text-lg leading-none ${n <= rating ? "text-amber-500" : "text-outline-variant"}`}
              >
                ★
              </button>
            ))}
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={2}
            maxLength={2000}
            aria-label="Nội dung đánh giá"
            placeholder="Chia sẻ cảm nhận về chất liệu, form dáng..."
            className="w-full text-body-sm border border-outline-variant rounded p-2 bg-surface-container-lowest"
          />
          <button
            type="submit"
            disabled={sending}
            className="px-3 py-1 rounded bg-secondary text-on-secondary text-caption font-semibold disabled:opacity-50"
          >
            {sending ? "Đang gửi..." : "Gửi đánh giá"}
          </button>
        </form>
      ) : (
        <button type="button" onClick={openAuthModal} className="text-caption text-primary underline">
          Đăng nhập để viết đánh giá
        </button>
      )}
      <ul className={`space-y-2 ${listClassName}`}>
        {reviews.map((r) => (
          <li key={r.id} className="text-body-sm">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-on-surface">{r.author}</span>
              <span className="text-amber-500">{"★".repeat(r.rating)}</span>
              {r.verified && <span className="text-caption text-primary">Đã mua hàng</span>}
              <span className="text-caption text-outline ml-auto">{r.date}</span>
            </div>
            <p className="text-on-surface-variant">{r.content}</p>
          </li>
        ))}
      </ul>
    </div>
  );
};
