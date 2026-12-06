import { z } from "zod";
import { careLevels, lightLevels } from "../config/schema";
import { paginationQuery } from "../utils/pagination";

// Form multipart mengirim semua nilai sebagai string, makanya pakai coerce
const boolFromForm = z.union([
  z.boolean(),
  z.enum(["true", "false"]).transform((v) => v === "true"),
]);

// Tanpa .default() supaya .partial() buat update aman (default diatur di database)
const plantFields = z.object({
  name: z.string().trim().min(2, "Nama tanaman minimal 2 karakter").max(150),
  latinName: z.string().trim().max(150).optional(),
  description: z.string().trim().optional(),
  price: z.coerce.number().int().positive("Harga harus lebih dari 0"),
  stock: z.coerce.number().int().min(0, "Stok tidak boleh minus").optional(),
  size: z.string().trim().max(30).optional(),
  careLevel: z.enum(careLevels).optional(),
  lightNeeds: z.enum(lightLevels).optional(),
  wateringFreq: z.string().trim().max(60).optional(),
  weightGram: z.coerce.number().int().positive().optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  isActive: boolFromForm.optional(),
});

export const createPlantSchema = plantFields;
export const updatePlantSchema = plantFields.partial();

export const listPlantsQuery = paginationQuery.extend({
  search: z.string().trim().optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  careLevel: z.enum(careLevels).optional(),
  lightNeeds: z.enum(lightLevels).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  sort: z.enum(["newest", "price_asc", "price_desc", "name"]).default("newest"),
});
