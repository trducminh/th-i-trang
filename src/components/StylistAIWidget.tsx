import React, { useEffect, useRef, useState } from "react";
import { useStore } from "../context/StoreContext";
import { formatVND } from "../data/mockData";
import { SafeImage } from "./common/SafeImage";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  stylingNote?: string;
  recommendedIds?: string[];
  imagePreview?: string;
  isError?: boolean;
}

const SUGGESTION_CHIPS = [
  { icon: "💼", label: "Phối đồ công sở thanh lịch", prompt: "Tư vấn cho tôi một set đồ công sở thanh lịch, chuyên nghiệp từ BST K&M." },
  { icon: "🥂", label: "Set dạ tiệc & sự kiện", prompt: "Tôi cần tư vấn đầm hoặc set trang phục dự tiệc tối sang trọng, tinh tế." },
  { icon: "📏", label: "Hướng dẫn chọn size theo số đo", prompt: "Tôi cao 1m62 nặng 52kg (86-66-92), nên chọn size nào hoặc dùng dịch vụ may đo riêng?" },
  { icon: "🌿", label: "Chọn chất liệu tự nhiên", prompt: "So sánh giúp tôi chất liệu Linen Pháp, Lụa Tơ Tằm và Wool Ý tại K&M Fashion." },
];

export const StylistAIWidget: React.FC = () => {
  const {
    isStylistOpen,
    openStylist,
    closeStylist,
    stylistPendingPrompt,
    clearStylistPendingPrompt,
    products,
    openQuickView,
    addToCart,
    showToast,
  } = useStore();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [attachedImage, setAttachedImage] = useState<{
    dataUrl: string;
    mimeType: string;
    name: string;
  } | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading, isStylistOpen]);

  const sendMessage = async (textOverride?: string) => {
    const queryText = (textOverride ?? input).trim();
    if (!queryText && !attachedImage) return;
    if (isLoading) return;

    const currentImage = attachedImage;
    if (!textOverride) setInput("");
    setAttachedImage(null);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: queryText || "Nhờ Stylist xem hình ảnh và tư vấn phối đồ giúp tôi.",
      imagePreview: currentImage?.dataUrl,
    };

    const historySnapshot = messages
      .filter((m) => !m.isError)
      .slice(-8)
      .map((m) => ({
        role: m.role,
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const catalogSummary = products
        .filter((p) => p.active)
        .map((p) => ({
          id: p.id,
          sku: p.sku,
          name: p.name,
          categoryLabel: p.categoryLabel,
          price: p.price,
          material: p.material,
          sizes: p.sizes,
          colors: p.colors.map((c) => c.name),
        }));

      const res = await fetch("/api/stylist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: queryText,
          history: historySnapshot,
          imageData: currentImage?.dataUrl,
          imageMimeType: currentImage?.mimeType,
          catalog: catalogSummary,
        }),
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        const errorText =
          typeof payload?.error === "string" && payload.error.trim()
            ? payload.error
            : `Máy chủ Stylist AI trả về lỗi (${res.status}). Vui lòng thử lại sau.`;
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: "assistant",
            text: errorText,
            isError: true,
          },
        ]);
        return;
      }

      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: payload.reply || "Tôi đã tiếp nhận yêu cầu của quý khách.",
        stylingNote: payload.stylingNote || undefined,
        recommendedIds: Array.isArray(payload.recommendedIds) ? payload.recommendedIds : [],
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Không thể kết nối tới máy chủ tư vấn Stylist AI.";
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          text: msg,
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isStylistOpen && stylistPendingPrompt) {
      const promptToSend = stylistPendingPrompt;
      clearStylistPendingPrompt();
      void sendMessage(promptToSend);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isStylistOpen, stylistPendingPrompt]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast("Hình ảnh đính kèm tối đa 5MB.", "warning");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAttachedImage({
          dataUrl: reader.result,
          mimeType: file.type || "image/jpeg",
          name: file.name,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleResetChat = () => {
    setMessages([]);
    setAttachedImage(null);
    setInput("");
    showToast("Đã làm mới phiên trò chuyện với Stylist AI.", "info");
  };

  return (
    <>
      {/* Floating Pill Button matching Stitch Placement */}
      <button
        type="button"
        onClick={() => openStylist()}
        style={{ bottom: "30%" }}
        aria-label="Mở K&M Atelier Stylist AI"
        className="fixed right-4 md:right-6 z-40 flex items-center gap-2.5 pl-3.5 pr-4 py-2.5 rounded-full bg-[#1b3b32] hover:bg-primary text-white shadow-[0_8px_28px_rgba(21,69,57,0.35)] border border-[#e5c592]/40 transition-all hover:scale-105 active:scale-95 group"
      >
        <span className="relative flex items-center justify-center w-7 h-7 rounded-full bg-[#2f5d50] text-[#ffdea9]">
          <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#1b3b32] animate-pulse" />
        </span>
        <div className="flex flex-col items-start leading-none">
          <span className="text-[11px] font-bold tracking-widest uppercase text-[#ffdea9]">
            STYLIST AI
          </span>
          <span className="text-[10px] text-emerald-200 hidden sm:block mt-0.5">
            Tư vấn 24/7
          </span>
        </div>
      </button>

      {/* AI Concierge Modal */}
      {isStylistOpen && (
        <div
          className="fixed inset-0 z-[110] bg-on-surface/40 backdrop-blur-xs flex items-end sm:items-center justify-center sm:justify-end p-2 sm:p-6"
          onClick={closeStylist}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[450px] bg-white rounded-2xl shadow-2xl overflow-hidden border border-stone-200/80 flex flex-col h-[700px] max-h-[92vh] relative"
          >
            {/* Header */}
            <header className="bg-[#1b3b32] text-white px-4 py-3.5 flex items-center justify-between shadow-md relative z-20 select-none shrink-0">
              <div className="flex items-center space-x-3">
                <div className="relative flex-shrink-0">
                  <div className="w-11 h-11 rounded-full border border-[#dfc194]/40 bg-[#132822] flex items-center justify-center shadow-inner text-[#f2e5d1] font-serif font-bold text-sm tracking-widest">
                    KM
                  </div>
                  <span
                    className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-400 border-2 border-[#1b3b32] rounded-full shadow-sm animate-pulse"
                    title="Đang trực tuyến"
                  />
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center space-x-2">
                    <h2 className="font-semibold text-[15px] tracking-wide text-white">
                      K&amp;M Atelier Stylist
                    </h2>
                    <span className="bg-[#e9d6b5] text-[#4d3b1b] text-[10px] font-bold px-1.5 py-0.5 rounded tracking-wider uppercase shadow-sm">
                      AI CONCIERGE
                    </span>
                  </div>
                  <div className="flex items-center text-xs text-emerald-300 font-light mt-0.5">
                    <span className="inline-block w-1.5 h-1.5 bg-emerald-400 rounded-full mr-1.5" />
                    <span className="truncate">Trực tuyến • Tư vấn phối đồ &amp; chọn size</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-1 text-stone-300">
                <button
                  type="button"
                  onClick={handleResetChat}
                  aria-label="Làm mới hội thoại"
                  title="Làm mới cuộc trò chuyện"
                  className="w-8 h-8 rounded-full hover:bg-white/10 active:bg-white/20 flex items-center justify-center transition-colors text-stone-200 hover:text-white"
                >
                  <span className="material-symbols-outlined text-[18px]">refresh</span>
                </button>
                <button
                  type="button"
                  onClick={closeStylist}
                  aria-label="Đóng cửa sổ"
                  title="Đóng"
                  className="w-8 h-8 rounded-full hover:bg-white/10 active:bg-white/20 flex items-center justify-center transition-colors text-stone-200 hover:text-white"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>
            </header>

            {/* Quick Suggestions Bar */}
            <div className="bg-[#fcfdfd] border-b border-stone-200/90 py-2.5 px-3 flex items-center space-x-2 z-10 shrink-0">
              <div className="flex items-center space-x-1.5 flex-shrink-0 pr-1.5 border-r border-stone-200 text-[#234a3f]">
                <span className="material-symbols-outlined text-[16px] text-[#2f5d50]">eco</span>
                <span className="text-[11px] font-bold tracking-wider text-amber-700">GỢI Ý:</span>
              </div>
              <div className="flex items-center space-x-2 overflow-x-auto no-scrollbar scroll-smooth">
                {SUGGESTION_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    disabled={isLoading}
                    onClick={() => void sendMessage(chip.prompt)}
                    className="whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium bg-stone-50 border border-stone-300 text-stone-700 hover:border-[#2f5d50] hover:text-[#1b3b32] hover:bg-[#eef5f2] transition-all flex items-center gap-1.5 shadow-xs active:scale-95 disabled:opacity-50"
                  >
                    <span>{chip.icon}</span>
                    <span>{chip.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Chat Body */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#f8faf9] custom-scrollbar"
            >
              <div className="text-center my-1">
                <span className="text-[11px] font-medium text-stone-400 bg-stone-200/60 px-2.5 py-0.5 rounded-full">
                  Hôm nay
                </span>
              </div>

              {/* Welcome Card */}
              <div className="flex items-start space-x-2.5 max-w-[95%]">
                <div className="w-7 h-7 rounded-full bg-[#1b3b32] border border-[#dfc194] flex items-center justify-center text-[#f2e5d1] font-serif font-bold text-[10px] flex-shrink-0 mt-1 shadow-sm">
                  KM
                </div>
                <div className="bg-white border border-stone-200/80 rounded-2xl rounded-tl-sm p-4 text-[13.5px] leading-relaxed text-stone-700 shadow-sm space-y-3">
                  <p>
                    Kính chào quý khách! Tôi là{" "}
                    <strong className="font-bold text-[#234a3f]">K&amp;M Atelier Stylist</strong> —
                    Chuyên viên tư vấn định hình phong cách độc quyền tại{" "}
                    <strong className="text-[#1b3b32] font-medium">K&amp;M Fashion</strong>.
                  </p>
                  <div className="pt-1">
                    <p className="font-medium text-stone-800 mb-1.5">
                      Tôi có thể hỗ trợ quý khách:
                    </p>
                    <ul className="space-y-1.5 pl-1">
                      <li className="flex items-start">
                        <span className="text-[#2f5d50] font-bold mr-2 text-base leading-none">
                          •
                        </span>
                        <span>
                          <strong className="font-semibold text-[#1b3b32]">
                            Phối đồ (Mix &amp; Match)
                          </strong>{" "}
                          cho từng hoàn cảnh
                        </span>
                      </li>
                      <li className="flex items-start">
                        <span className="text-[#2f5d50] font-bold mr-2 text-base leading-none">
                          •
                        </span>
                        <span>
                          <strong className="font-semibold text-[#1b3b32]">
                            Chọn size chuẩn xác
                          </strong>{" "}
                          theo số đo cơ thể
                        </span>
                      </li>
                      <li className="flex items-start">
                        <span className="text-[#2f5d50] font-bold mr-2 text-base leading-none">
                          •
                        </span>
                        <span>
                          <strong className="font-semibold text-[#1b3b32]">
                            Chất liệu tự nhiên cao cấp
                          </strong>{" "}
                          (Linen, Lụa tơ tằm, Wool Ý)
                        </span>
                      </li>
                    </ul>
                  </div>
                  <p className="text-stone-600 text-xs pt-1 border-t border-dashed border-stone-200">
                    Quý khách có thể nhập câu hỏi, đính kèm ảnh dáng người hoặc chọn nhanh các gợi ý bên dưới.
                  </p>
                </div>
              </div>

              {messages.length === 0 && (
                <div className="pl-9 space-y-2">
                  <p className="text-[11px] text-stone-500 font-medium uppercase tracking-wider">
                    Gợi ý dành cho bạn:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        void sendMessage("Tôi cần tư vấn đầm dự tiệc tối sang trọng")
                      }
                      className="text-xs bg-white text-[#234a3f] hover:bg-[#2f5d50] hover:text-white border border-[#2f5d50]/30 rounded-lg px-3 py-1.5 transition-all text-left shadow-xs"
                    >
                      &ldquo;Tôi cần tư vấn đầm dự tiệc tối sang trọng&rdquo;
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void sendMessage("Cách đo vòng ngực & eo chuẩn may đo tại K&M")
                      }
                      className="text-xs bg-white text-[#234a3f] hover:bg-[#2f5d50] hover:text-white border border-[#2f5d50]/30 rounded-lg px-3 py-1.5 transition-all text-left shadow-xs"
                    >
                      &ldquo;Cách đo vòng ngực &amp; eo chuẩn may đo&rdquo;
                    </button>
                  </div>
                </div>
              )}

              {/* Message Feed */}
              {messages.map((msg) => {
                if (msg.role === "user") {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[82%] bg-[#154539] text-white rounded-2xl rounded-tr-sm px-4 py-2.5 text-[13.5px] leading-relaxed shadow-sm space-y-2">
                        {msg.imagePreview && (
                          <img
                            src={msg.imagePreview}
                            alt="Hình ảnh đính kèm"
                            className="w-40 max-h-44 object-cover rounded-lg border border-white/20"
                          />
                        )}
                        <p className="whitespace-pre-line">{msg.text}</p>
                      </div>
                    </div>
                  );
                }

                const matchedRecs = (msg.recommendedIds || [])
                  .map((id) => products.find((p) => p.id.toUpperCase() === id.toUpperCase()))
                  .filter((p): p is NonNullable<typeof p> => Boolean(p));

                return (
                  <div key={msg.id} className="flex items-start space-x-2.5 max-w-[96%]">
                    <div className="w-7 h-7 rounded-full bg-[#1b3b32] border border-[#dfc194] flex items-center justify-center text-[#f2e5d1] font-serif font-bold text-[10px] flex-shrink-0 mt-1 shadow-sm">
                      KM
                    </div>
                    <div className="flex-1 space-y-2.5 min-w-0">
                      <div
                        className={`rounded-2xl rounded-tl-sm p-3.5 text-[13.5px] leading-relaxed shadow-sm ${
                          msg.isError
                            ? "bg-error-container/70 border border-error/30 text-on-error-container"
                            : "bg-white border border-stone-200/80 text-stone-700"
                        }`}
                      >
                        <p className="whitespace-pre-line">{msg.text}</p>
                        {msg.stylingNote && (
                          <div className="mt-2.5 p-2.5 rounded-lg bg-[#f9f4ec] border border-[#dfc194]/60 text-[12px] text-[#59431b] flex items-start gap-2">
                            <span className="material-symbols-outlined text-[16px] text-[#8c6b32] shrink-0 mt-0.5">
                              tips_and_updates
                            </span>
                            <span>{msg.stylingNote}</span>
                          </div>
                        )}
                      </div>

                      {matchedRecs.length > 0 && (
                        <div className="space-y-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                            Thiết kế K&amp;M đề xuất cho quý khách:
                          </span>
                          {matchedRecs.map((prod) => (
                            <div
                              key={prod.id}
                              className="bg-white border border-stone-200/90 rounded-xl p-2.5 flex items-center gap-3 shadow-xs hover:border-[#2f5d50] transition-colors"
                            >
                              <button
                                type="button"
                                onClick={() => openQuickView(prod)}
                                className="w-12 h-16 rounded-lg overflow-hidden shrink-0 bg-stone-100"
                              >
                                <SafeImage
                                  src={prod.image}
                                  alt={prod.name}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                              <div className="flex-1 min-w-0">
                                <button
                                  type="button"
                                  onClick={() => openQuickView(prod)}
                                  className="text-xs font-semibold text-stone-800 hover:text-primary truncate block w-full text-left"
                                >
                                  {prod.name}
                                </button>
                                <p className="text-[11px] text-stone-500 truncate">
                                  {prod.material}
                                </p>
                                <div className="flex items-center justify-between mt-1">
                                  <span className="text-xs font-bold text-primary tabular-nums">
                                    {formatVND(prod.price)}
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => openQuickView(prod)}
                                      className="text-[11px] px-2 py-0.5 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 font-medium"
                                    >
                                      Xem
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => addToCart(prod)}
                                      className="text-[11px] px-2 py-0.5 rounded bg-primary text-white hover:bg-primary-container font-medium"
                                    >
                                      + Giỏ
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex items-start space-x-2.5">
                  <div className="w-7 h-7 rounded-full bg-[#1b3b32] border border-[#dfc194] flex items-center justify-center text-[#f2e5d1] font-serif font-bold text-[10px] flex-shrink-0 shadow-sm">
                    KM
                  </div>
                  <div className="bg-white border border-stone-200/80 rounded-2xl rounded-tl-sm px-4 py-3 text-xs text-stone-500 shadow-sm flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce"
                      style={{ animationDelay: "0.15s" }}
                    />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce"
                      style={{ animationDelay: "0.3s" }}
                    />
                    <span>Stylist đang phân tích số đo &amp; phối đồ...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Chat Input Area */}
            <div className="p-3 bg-white border-t border-stone-200/90 shadow-lg shrink-0">
              {attachedImage && (
                <div className="mb-2 flex items-center justify-between bg-stone-100 rounded-lg px-2.5 py-1.5 border border-stone-200">
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src={attachedImage.dataUrl}
                      alt="Preview"
                      className="w-8 h-8 rounded object-cover shrink-0"
                    />
                    <span className="text-xs text-stone-700 truncate">{attachedImage.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAttachedImage(null)}
                    className="text-stone-400 hover:text-error p-1"
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span>
                  </button>
                </div>
              )}

              <form
                className="flex items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage();
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={isLoading}
                    placeholder="Nhập câu hỏi hoặc chọn gợi ý bên trên..."
                    className="w-full text-xs sm:text-[13px] text-stone-800 placeholder-stone-400 bg-stone-50 border border-stone-300 rounded-xl px-4 py-2.5 pr-10 focus:outline-none focus:ring-2 focus:ring-[#2f5d50]/40 focus:border-[#2f5d50] transition shadow-inner"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Gửi kèm hình ảnh phong cách"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-[#234a3f] transition"
                  >
                    <span className="material-symbols-outlined text-[18px]">add_photo_alternate</span>
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={isLoading || (!input.trim() && !attachedImage)}
                  aria-label="Gửi tin nhắn"
                  className="h-10 w-10 flex-shrink-0 bg-[#3d7867] hover:bg-[#2f5d50] disabled:opacity-50 active:scale-95 text-white rounded-xl flex items-center justify-center transition shadow-md group"
                >
                  <span className="material-symbols-outlined text-[18px] group-hover:translate-x-0.5 transition-transform">
                    send
                  </span>
                </button>
              </form>

              <footer className="mt-2.5 flex items-center justify-between text-[11px] text-stone-400 px-1 border-t border-stone-100 pt-1.5">
                <span className="truncate">Hỗ trợ tư vấn phối đồ &amp; chọn size thời trang may đo</span>
                <span className="font-medium text-[#234a3f] flex-shrink-0 ml-2">
                  Shop K&amp;M Fashion
                </span>
              </footer>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
