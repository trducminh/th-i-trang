import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { NextFunction, Request, Response } from "express";

export type RoleKey = "super_admin" | "inventory" | "orders" | "stylist";

export interface AuthInfo {
  customerId?: string;
  admin?: { id: string; role: RoleKey };
}

declare global {
  namespace Express {
    interface Request {
      auth: AuthInfo;
    }
  }
}

if (process.env.NODE_ENV === "production" && !process.env.JWT_SECRET) {
  throw new Error("Thiếu JWT_SECRET trong môi trường production.");
}
const SECRET = process.env.JWT_SECRET || "km-fashion-dev-secret-change-me";
const MAX_AGE_MS = 7 * 24 * 3600 * 1000;
export const CUSTOMER_COOKIE = "km_customer";
export const ADMIN_COOKIE = "km_admin";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const hashPassword = (plain: string) => bcrypt.hash(plain, 10);

/** Dữ liệu mẫu lưu SHA-256; tài khoản mới lưu bcrypt. Trả về needsUpgrade để đổi sang bcrypt. */
export async function verifyPassword(stored: string | null, plain: string) {
  if (!stored) return { ok: false, needsUpgrade: false };
  if (stored.startsWith("$2")) return { ok: await bcrypt.compare(plain, stored), needsUpgrade: false };
  const sha = crypto.createHash("sha256").update(plain).digest("hex");
  return { ok: sha === stored.toLowerCase(), needsUpgrade: true };
}

function parseCookies(header?: string) {
  const out: Record<string, string> = {};
  for (const part of (header || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function verify<T>(token?: string): T | null {
  if (!token) return null;
  try {
    return jwt.verify(token, SECRET) as T;
  } catch {
    return null;
  }
}

export function setAuthCookie(res: Response, name: string, payload: object) {
  const token = jwt.sign(payload, SECRET, { expiresIn: Math.floor(MAX_AGE_MS / 1000) });
  res.cookie(name, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: MAX_AGE_MS,
    path: "/",
  });
}

export type ResetKind = "reset-customer" | "reset-admin";

/**
 * Token đặt mật khẩu. Khóa ký gồm cả mật khẩu đang lưu nên token
 * chỉ dùng được một lần: đổi mật khẩu xong là token cũ hết hiệu lực.
 */
export const signResetToken = (kind: ResetKind, id: string, storedPassword: string | null, expiresIn: "30m" | "3d") =>
  jwt.sign({ sub: id, kind }, SECRET + (storedPassword || ""), { expiresIn });

/** Đọc phần nội dung chưa xác thực, dùng để tìm tài khoản trước khi gọi isResetTokenValid. */
export function peekResetToken(token: string): { sub: string; kind: ResetKind } | null {
  const p = jwt.decode(token) as { sub?: string; kind?: string } | null;
  return p && typeof p === "object" && p.sub && (p.kind === "reset-customer" || p.kind === "reset-admin")
    ? { sub: p.sub, kind: p.kind }
    : null;
}

export function isResetTokenValid(token: string, storedPassword: string | null) {
  try {
    jwt.verify(token, SECRET + (storedPassword || ""));
    return true;
  } catch {
    return false;
  }
}

/** Token thanh toán mô phỏng, chỉ người vừa đặt đơn mới có. */
export const signPayToken = (orderId: string) => jwt.sign({ sub: orderId, kind: "pay" }, SECRET, { expiresIn: "30m" });
export function readPayToken(token: string) {
  const p = verify<{ sub: string; kind: string }>(token);
  return p?.kind === "pay" ? p.sub : null;
}

export const clearAuthCookie = (res: Response, name: string) => res.clearCookie(name, { path: "/" });

export function readAuth(req: Request, _res: Response, next: NextFunction) {
  const cookies = parseCookies(req.headers.cookie);
  const c = verify<{ sub: string; kind: string }>(cookies[CUSTOMER_COOKIE]);
  const a = verify<{ sub: string; kind: string; role: RoleKey }>(cookies[ADMIN_COOKIE]);
  req.auth = {
    customerId: c?.kind === "customer" ? c.sub : undefined,
    admin: a?.kind === "admin" ? { id: a.sub, role: a.role } : undefined,
  };
  next();
}

export const requireAdmin =
  (...roles: RoleKey[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const admin = req.auth?.admin;
    if (!admin) return next(new HttpError(401, "Vui lòng đăng nhập quản trị."));
    if (roles.length && admin.role !== "super_admin" && !roles.includes(admin.role)) {
      return next(new HttpError(403, "Tài khoản của bạn không có quyền thực hiện thao tác này."));
    }
    next();
  };

export function requireCustomer(req: Request, _res: Response, next: NextFunction) {
  if (!req.auth?.customerId) return next(new HttpError(401, "Vui lòng đăng nhập tài khoản thành viên."));
  next();
}

/** Giới hạn số lần gọi theo khóa (IP...) trong một cửa sổ thời gian, lưu trong bộ nhớ. */
export function rateLimit(opts: { windowMs: number; max: number; message: string; key?: (req: Request) => string }) {
  const hits = new Map<string, number[]>();
  return (req: Request, _res: Response, next: NextFunction) => {
    const key = opts.key ? opts.key(req) : req.ip || "unknown";
    const now = Date.now();
    const list = (hits.get(key) || []).filter((t) => now - t < opts.windowMs);
    if (list.length >= opts.max) return next(new HttpError(429, opts.message));
    list.push(now);
    hits.set(key, list);
    next();
  };
}

/** Khóa đăng nhập quản trị sau 5 lần sai trong 15 phút. */
const LOCK_MAX = 5;
const LOCK_MS = 15 * 60 * 1000;
const failures = new Map<string, { count: number; until: number }>();

export function assertNotLocked(email: string) {
  const f = failures.get(email.toLowerCase());
  if (f && f.until > Date.now()) {
    const mins = Math.ceil((f.until - Date.now()) / 60000);
    throw new HttpError(423, `Tài khoản tạm khóa do nhập sai ${LOCK_MAX} lần. Thử lại sau ${mins} phút.`);
  }
}

export function recordLoginFailure(email: string) {
  const k = email.toLowerCase();
  const f = failures.get(k);
  const count = (f && f.until <= Date.now() && f.count >= LOCK_MAX ? 0 : f?.count || 0) + 1;
  failures.set(k, { count, until: count >= LOCK_MAX ? Date.now() + LOCK_MS : 0 });
  return LOCK_MAX - count;
}

export const clearLoginFailures = (email: string) => failures.delete(email.toLowerCase());
