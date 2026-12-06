import { z } from "zod";

// Dipakai ulang di semua query list: ?page=1&limit=12
export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const getPagination = (q: { page: number; limit: number }) => ({
  page: q.page,
  limit: q.limit,
  offset: (q.page - 1) * q.limit,
});

export const buildMeta = (page: number, limit: number, total: number) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});
