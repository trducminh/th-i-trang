import { Router } from "express";
import { GoogleGenAI, Type } from "@google/genai";
import { HttpError, rateLimit, readAuth } from "./auth";
import { getCustomerMeasurementsText, getStylistCatalog } from "./api";

export const STYLIST_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/heic", "image/heif"];

interface StylistMessage {
  role: "user" | "assistant";
  text: string;
}

/** Kích thước thật (byte) của chuỗi base64. */
export const base64Bytes = (b64: string) => {
  const clean = b64.replace(/^data:[^;]+;base64,/, "").replace(/\s/g, "");
  const pad = clean.endsWith("==") ? 2 : clean.endsWith("=") ? 1 : 0;
  return Math.floor((clean.length * 3) / 4) - pad;
};

export function createStylistRouter() {
  const r = Router();
  const limiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: Number(process.env.STYLIST_RATE_LIMIT) || 20,
    message: "Quý khách đã hỏi Stylist AI quá nhiều trong 1 giờ. Vui lòng thử lại sau.",
  });

  r.post("/stylist", readAuth, limiter, async (req, res, next) => {
    try {
      const body = req.body || {};
      const userMessage = typeof body.message === "string" ? body.message.trim().slice(0, 2000) : "";
      const imageData = typeof body.imageData === "string" ? body.imageData : "";
      if (!userMessage && !imageData) {
        throw new HttpError(400, "Vui lòng nhập câu hỏi hoặc đính kèm hình ảnh để Stylist tư vấn.");
      }
      if (imageData) {
        if (!IMAGE_TYPES.includes(body.imageMimeType)) throw new HttpError(400, "Định dạng ảnh không được hỗ trợ.");
        if (base64Bytes(imageData) > MAX_IMAGE_BYTES) throw new HttpError(413, "Ảnh đính kèm vượt quá 5MB.");
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) throw new HttpError(500, "Dịch vụ Stylist AI chưa được cấu hình khóa API trên máy chủ.");

      const catalog = await getStylistCatalog();
      const catalogText = catalog
        .map(
          (p) =>
            `- [${p.id}] ${p.name} (${p.categoryLabel}, SKU: ${p.sku}) | Giá: ${p.price.toLocaleString("vi-VN")} đ | Chất liệu: ${p.material} | Size còn hàng: ${
              [...new Set(p.variants.filter((v) => v.stock > 0).map((v) => v.size))].join(", ") || "hết hàng"
            } | Màu: ${p.colors.map((c) => c.name).join(", ")}`
        )
        .join("\n");
      const measurements = req.auth.customerId ? await getCustomerMeasurementsText(req.auth.customerId) : "";

      const systemInstruction = `Bạn là K&M Atelier Stylist, chuyên viên tư vấn phong cách tại K&M Fashion (thời trang thiết kế cao cấp, thanh lịch hiện đại với chất liệu tự nhiên như Linen Pháp, Lụa tơ tằm Bảo Lộc, Wool Ý).

Nhiệm vụ:
1. Trả lời bằng tiếng Việt trang nhã, xưng "tôi" và gọi khách là "quý khách".
2. Tư vấn phối đồ, chọn size (XS, S, M, L, XL), chọn chất liệu theo dịp và màu da. Cửa hàng không nhận may đo riêng.
3. Chỉ gợi ý sản phẩm có trong danh mục dưới đây bằng id chính xác trong recommendedIds (tối đa 3).
4. Nếu có ảnh, phân tích phong cách, dáng người, tông màu và gợi ý phối đồ phù hợp.
${measurements ? `5. Số đo đã lưu của khách: ${measurements} Hãy dùng số đo này để gợi ý size cụ thể.` : ""}

Danh mục sản phẩm hiện có:
${catalogText}`;

      const history: StylistMessage[] = Array.isArray(body.history) ? body.history : [];
      const historyParts = history
        .slice(-8)
        .filter((m) => typeof m?.text === "string" && m.text)
        .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.text.slice(0, 2000) }] }));

      const currentParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (imageData) {
        currentParts.push({ inlineData: { mimeType: body.imageMimeType, data: imageData.replace(/^data:[^;]+;base64,/, "") } });
      }
      currentParts.push({ text: userMessage || "Hãy phân tích hình ảnh này và tư vấn phối đồ theo phong cách K&M Fashion." });

      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: STYLIST_MODEL,
        contents: [...historyParts, { role: "user", parts: currentParts }],
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: { type: Type.STRING, description: "Câu trả lời tư vấn bằng tiếng Việt." },
              stylingNote: { type: Type.STRING, description: "Một lời khuyên ngắn (1 câu)." },
              recommendedIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Tối đa 3 id sản phẩm (ví dụ: P01, P02).",
              },
            },
            required: ["reply", "recommendedIds"],
          },
        },
      });

      const rawText = response.text;
      if (!rawText) throw new HttpError(502, "Stylist AI không nhận được phản hồi hợp lệ. Vui lòng thử lại.");
      let parsed: { reply?: string; stylingNote?: string; recommendedIds?: string[] };
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = { reply: rawText, recommendedIds: [] };
      }
      const validIds = new Set(catalog.map((p) => p.id));
      res.json({
        reply: parsed.reply || rawText,
        stylingNote: parsed.stylingNote || "",
        recommendedIds: (Array.isArray(parsed.recommendedIds) ? parsed.recommendedIds : []).filter((id) => validIds.has(id)).slice(0, 3),
      });
    } catch (err) {
      if (err instanceof HttpError) return next(err);
      console.error("[Stylist AI Error]", err);
      next(new HttpError(500, `Không thể xử lý yêu cầu tư vấn: ${err instanceof Error ? err.message : "lỗi không xác định"}`));
    }
  });

  return r;
}
