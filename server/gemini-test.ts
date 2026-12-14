import "dotenv/config";
import type { AddressInfo } from "net";
import { GoogleGenAI } from "@google/genai";
import { createApiApp } from "./app";
import { STYLIST_MODEL } from "./stylist";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error("Chưa điền GEMINI_API_KEY trong file .env.");
  process.exit(1);
}

// Gọi đúng API mà widget dùng, gồm cả danh mục sản phẩm từ DB
const server = createApiApp().listen(0, "127.0.0.1", async () => {
  const { port } = server.address() as AddressInfo;
  const res = await fetch(`http://127.0.0.1:${port}/api/stylist`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: "Gợi ý giúp tôi một bộ đồ đi làm thanh lịch." }),
  });
  const data = await res.json();
  if (res.ok) {
    console.log(`Stylist AI hoạt động (model ${STYLIST_MODEL}).\nTrả lời: ${data.reply}\nSản phẩm gợi ý: ${data.recommendedIds.join(", ") || "không có"}`);
    process.exit(0);
  }
  console.error(`Thất bại (${res.status}): ${data.error}`);
  try {
    const names: string[] = [];
    for await (const m of await new GoogleGenAI({ apiKey }).models.list()) {
      if (m.name && m.supportedActions?.includes("generateContent")) names.push(m.name.replace("models/", ""));
    }
    console.error(`Khóa hợp lệ. Model dùng được cho GEMINI_MODEL: ${names.join(", ")}`);
  } catch {
    console.error("Không lấy được danh sách model: kiểm tra lại khóa hoặc kết nối mạng.");
  }
  process.exit(1);
});
