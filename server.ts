import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface CatalogSummaryItem {
  id: string;
  sku: string;
  name: string;
  categoryLabel: string;
  price: number;
  material: string;
  sizes: string[];
  colors: string[];
}

interface StylistMessage {
  role: "user" | "assistant";
  text: string;
}

interface StylistRequestBody {
  message: string;
  history?: StylistMessage[];
  imageData?: string;
  imageMimeType?: string;
  catalog?: CatalogSummaryItem[];
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: "10mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "K&M Fashion Atelier API" });
  });

  app.post("/api/stylist", async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        error: "Dịch vụ Stylist AI chưa được cấu hình khóa API trên máy chủ.",
      });
    }

    const body = (req.body || {}) as StylistRequestBody;
    const userMessage = typeof body.message === "string" ? body.message.trim() : "";

    if (!userMessage && !body.imageData) {
      return res.status(400).json({
        error: "Vui lòng nhập câu hỏi hoặc đính kèm hình ảnh để Stylist tư vấn.",
      });
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { "User-Agent": "aistudio-build" } },
      });

      const catalogList = Array.isArray(body.catalog) ? body.catalog : [];
      const catalogText = catalogList
        .map(
          (item) =>
            `- [${item.id}] ${item.name} (${item.categoryLabel}, SKU: ${item.sku}) | Giá: ${item.price.toLocaleString("vi-VN")} đ | Chất liệu: ${item.material} | Size: ${item.sizes.join(", ")} | Màu: ${item.colors.join(", ")}`
        )
        .join("\n");

      const systemInstruction = `Bạn là K&M Atelier Stylist — Chuyên viên tư vấn định hình phong cách độc quyền tại K&M Fashion (thương hiệu thời trang thiết kế cao cấp, thanh lịch hiện đại với triết lý may đo thủ công và chất liệu tự nhiên như Linen Pháp, Lụa tơ tằm Bảo Lộc, Wool Ý).

Nhiệm vụ của bạn:
1. Trả lời bằng tiếng Việt trang nhã, tinh tế, xưng "tôi" và gọi khách hàng là "quý khách".
2. Tư vấn chính xác cách phối đồ (Mix & Match), chọn kích thước (XS, S, M, L, XL hoặc May đo riêng Bespoke theo số đo chiều cao, cân nặng, vòng ngực/eo/mông), hoặc chọn chất liệu phù hợp theo dịp (công sở, tiệc tối, dạo phố, thời tiết) và màu da.
3. Chỉ gợi ý sản phẩm thực sự có trong danh mục K&M dưới đây bằng mã id chính xác trong mảng recommendedIds (chọn tối đa 3 sản phẩm phù hợp nhất, nếu câu hỏi chỉ hỏi chung về cách đo thì có thể để mảng rỗng hoặc 1-2 gợi ý nhẹ nhàng).
4. Nếu khách hàng gửi kèm hình ảnh, hãy phân tích phong cách/dáng người/tông màu trong ảnh và đưa ra gợi ý phối đồ K&M hài hòa.

Danh mục sản phẩm hiện có tại K&M Fashion:
${catalogText}`;

      const historyParts: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];
      if (Array.isArray(body.history)) {
        for (const msg of body.history.slice(-8)) {
          if (!msg?.text) continue;
          historyParts.push({
            role: msg.role === "assistant" ? "model" : "user",
            parts: [{ text: msg.text }],
          });
        }
      }

      const currentParts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (body.imageData && body.imageMimeType) {
        const cleanBase64 = body.imageData.replace(/^data:[^;]+;base64,/, "");
        currentParts.push({
          inlineData: {
            mimeType: body.imageMimeType,
            data: cleanBase64,
          },
        });
      }

      currentParts.push({
        text: userMessage || "Hãy phân tích hình ảnh này và tư vấn phối đồ theo phong cách K&M Fashion.",
      });

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: [
          ...historyParts,
          {
            role: "user",
            parts: currentParts,
          },
        ],
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description:
                  "Câu trả lời tư vấn chi tiết, thanh lịch bằng tiếng Việt (có thể dùng xuống dòng nhẹ nhàng để dễ đọc).",
              },
              stylingNote: {
                type: Type.STRING,
                description:
                  "Một lời khuyên ngắn gọn đắt giá (1 câu) về cách phối phụ kiện hoặc bảo quản chất liệu.",
              },
              recommendedIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  "Danh sách tối đa 3 mã id sản phẩm phù hợp nhất từ danh mục K&M (ví dụ: P01, P02).",
              },
            },
            required: ["reply", "recommendedIds"],
          },
        },
      });

      const rawText = response.text;
      if (!rawText) {
        return res.status(502).json({
          error: "Stylist AI không nhận được phản hồi hợp lệ. Vui lòng thử lại.",
        });
      }

      let parsed: {
        reply?: string;
        stylingNote?: string;
        recommendedIds?: string[];
      };
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = {
          reply: rawText,
          recommendedIds: [],
        };
      }

      return res.json({
        reply: parsed.reply || rawText,
        stylingNote: parsed.stylingNote || "",
        recommendedIds: Array.isArray(parsed.recommendedIds)
          ? parsed.recommendedIds
          : [],
      });
    } catch (error) {
      console.error("[Stylist AI Error]", error);
      const message =
        error instanceof Error
          ? error.message
          : "Không thể kết nối với K&M Stylist AI.";
      return res.status(500).json({
        error: `Không thể xử lý yêu cầu tư vấn: ${message}`,
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      const indexFile = path.join(distPath, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build output not found.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`K&M Fashion server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
