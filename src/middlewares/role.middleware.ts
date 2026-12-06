import type { RequestHandler } from "express";
import { AppError } from "../utils/appError";

// Pakai SETELAH authenticate
export const authorize =
  (...roles: Array<"admin" | "customer">): RequestHandler =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError("Kamu tidak punya akses ke fitur ini", 403);
    }
    next();
  };

export const isAdmin = authorize("admin");
