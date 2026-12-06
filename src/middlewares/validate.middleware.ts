import type { RequestHandler } from "express";
import type { ZodType } from "zod";

// Validasi req.body. Kalau gagal, ZodError ditangkap error.middleware
// Untuk query string, parse langsung di controller: schema.parse(req.query)
export const validate =
  (schema: ZodType): RequestHandler =>
  (req, _res, next) => {
    req.body = schema.parse(req.body ?? {});
    next();
  };
