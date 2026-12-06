import type { RequestHandler } from "express";
import { AppError } from "../utils/appError";
import { verifyToken } from "../utils/jwt";

// Header yang diharapkan: Authorization: Bearer <token>
export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw new AppError("Silakan login dulu", 401);
  }

  try {
    req.user = verifyToken(header.slice(7));
  } catch {
    throw new AppError("Token tidak valid atau sudah kedaluwarsa", 401);
  }

  next();
};
