import type { ErrorRequestHandler } from "express";
import multer from "multer";
import { ZodError } from "zod";
import { env } from "../config/env";
import { AppError } from "../utils/appError";

// Harus 4 parameter, kalau tidak Express nggak menganggapnya error handler
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  // Input tidak lolos validasi zod
  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: "Data yang dikirim tidak valid",
      errors: err.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      })),
    });
    return;
  }

  // Error upload file (multer)
  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Ukuran file maksimal 2MB"
        : `Upload gagal: ${err.message}`;
    res.status(400).json({ success: false, message });
    return;
  }

  // Error buatan kita sendiri
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ success: false, message: err.message });
    return;
  }

  // Error MySQL (drizzle versi baru membungkusnya di err.cause)
  const dbCode = err?.code ?? err?.cause?.code;
  if (dbCode === "ER_DUP_ENTRY") {
    res.status(409).json({ success: false, message: "Data sudah ada (duplikat)" });
    return;
  }
  if (dbCode === "ER_ROW_IS_REFERENCED_2") {
    res.status(409).json({
      success: false,
      message: "Data masih dipakai oleh data lain, tidak bisa dihapus",
    });
    return;
  }

  console.error(err);
  res.status(500).json({
    success: false,
    message:
      env.NODE_ENV === "production"
        ? "Terjadi kesalahan pada server"
        : (err?.message ?? "Terjadi kesalahan pada server"),
  });
};
