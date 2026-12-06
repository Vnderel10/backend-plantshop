import { z } from "zod";

export const addToCartSchema = z.object({
  plantId: z.coerce.number().int().positive("plantId tidak valid"),
  quantity: z.coerce.number().int().min(1, "Jumlah minimal 1").default(1),
});

export const updateCartItemSchema = z.object({
  quantity: z.coerce.number().int().min(1, "Jumlah minimal 1"),
});
