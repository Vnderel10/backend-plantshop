import { AppError } from "./appError";

// Ambil id dari req.params dengan aman: parseId(req.params.id)
export const parseId = (value: unknown, label = "ID"): number => {
  const n = Number(Array.isArray(value) ? value[0] : value);
  if (!Number.isInteger(n) || n <= 0) {
    throw new AppError(`${label} tidak valid`, 400);
  }
  return n;
};
