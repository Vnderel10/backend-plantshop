import type { NextFunction, Request, RequestHandler, Response } from "express";

// Error yang pesannya aman ditampilkan ke user
export class AppError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
  }
}

// Bungkus handler async biar error otomatis masuk ke error middleware
export const asyncHandler =
  (
    fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
  ): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };
