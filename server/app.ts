import express from "express";
import helmet from "helmet";
import { apiErrorHandler, createApiRouter, UPLOAD_DIR } from "./api";
import { ensureSchema } from "./migrate";
import { createStylistRouter } from "./stylist";

/** Ứng dụng Express (không gồm Vite và listen) để dùng chung cho server và kiểm thử. */
export function createApiApp() {
  const app = express();
  app.set("trust proxy", "loopback");
  app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
  app.use(express.json({ limit: "8mb" }));
  app.use("/uploads", express.static(UPLOAD_DIR, { maxAge: "7d" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "K&M Fashion Atelier API" });
  });

  app.use("/api", (_req, _res, next) => {
    ensureSchema().then(() => next(), next);
  });
  app.use("/api", createStylistRouter());
  app.use("/api", createApiRouter());
  app.use("/api", (_req, res) => res.status(404).json({ error: "Không tìm thấy API." }));
  app.use("/api", apiErrorHandler);
  return app;
}
