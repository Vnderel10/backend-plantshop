import { z } from "zod";
import { orderStatuses } from "../config/schema";
import { paginationQuery } from "../utils/pagination";

export const checkoutSchema = z.object({
  addressId: z.coerce.number().int().positive("Pilih alamat pengiriman"),
  courier: z.string().trim().max(50).optional(),
  note: z.string().trim().max(255).optional(),
});

// Dipakai admin buat ubah status pesanan
export const updateOrderStatusSchema = z.object({
  status: z.enum(orderStatuses),
  courier: z.string().trim().max(50).optional(),
  trackingNumber: z.string().trim().max(100).optional(),
});

export const orderListQuery = paginationQuery.extend({
  status: z.enum(orderStatuses).optional(),
  search: z.string().trim().optional(),
});
