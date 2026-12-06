import type { Response } from "express";

export const sendSuccess = (
  res: Response,
  data: unknown = null,
  message = "OK",
  statusCode = 200,
  meta?: Record<string, unknown>,
) => {
  res.status(statusCode).json({
    success: true,
    message,
    data,
    ...(meta ? { meta } : {}),
  });
};
