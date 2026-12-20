import { Router } from "express";
import { GoogleGenAI, Type } from "@google/genai";
import { HttpError, rateLimit, readAuth } from "./auth";
import { getCustomerMeasurementsText, getStylistCatalog } from "./api";

export const STYLIST_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
export const STYLIST_FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || "";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const RETRY_STATUSES = new Set([429, 500, 503, 504]);
const RETRY_DELAYS_MS = [1000, 2500];

const errorStatus = (err: unknown): number | undefined => {
  const s = (err as { status?: unknown })?.status;
  if (typeof s === "number") return s;
  const m = err instanceof Error ? err.message : "";
  const code = m.match(/"code"\s*:\s*(\d{3})/);
  if (code) return Number(code[1]);
  if (/UNAVAILABLE|overloaded|high demand/i.test(m)) return 503;
  if (/RESOURCE_EXHAUSTED/i.test(m)) return 429;
  return undefined;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Gọi Gemini, thử lại khi quá tải rồi chuyển sang model dự phòng (nếu có). */
async function generateWithRetry<T>(call: (model: string) => Promise<T>): Promise<T> {
  const models = [STYLIST_MODEL, STYLIST_FALLBACK_MODEL].filter((m, i, a) => m && a.indexOf(m) === i);
  let lastErr: unknown;
  for (const model of models) {
    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
      try {
        return await call(model);
      } catch (err) {
        lastErr = err;
        const status = errorStatus(err);
        if (!status || !RETRY_STATUSES.has(status)) throw err;
        if (attempt < RETRY_DELAYS_MS.length) await sleep(RETRY_DELAYS_MS[attempt]);
      }
    }
  }
  throw lastErr;
}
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
      const response = await generateWithRetry((model) => ai.models.generateContent({
        model,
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
      }));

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
      const status = errorStatus(err);
      if (status === 503 || status === 504) {
        return next(new HttpError(503, "Stylist AI đang quá tải, quý khách vui lòng thử lại sau ít phút."));
      }
      if (status === 429) {
        return next(new HttpError(503, "Stylist AI tạm hết lượt xử lý, quý khách vui lòng thử lại sau."));
      }
      next(new HttpError(500, `Không thể xử lý yêu cầu tư vấn: ${err instanceof Error ? err.message : "lỗi không xác định"}`));
    }
  });

  return r;
}
