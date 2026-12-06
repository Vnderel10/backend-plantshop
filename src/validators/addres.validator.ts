import { z } from "zod";

// Sengaja tanpa .default() supaya .partial() buat update aman
export const addressSchema = z.object({
  label: z.string().trim().min(1).max(50).optional(),
  recipientName: z.string().trim().min(2, "Nama penerima wajib diisi").max(100),
  phone: z.string().trim().min(8, "Nomor HP terlalu pendek").max(20),
  province: z.string().trim().min(2, "Provinsi wajib diisi").max(100),
  city: z.string().trim().min(2, "Kota/kabupaten wajib diisi").max(100),
  district: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().min(4, "Kode pos tidak valid").max(10),
  fullAddress: z.string().trim().min(5, "Alamat lengkap wajib diisi"),
  isDefault: z.boolean().optional(),
});

export const updateAddressSchema = addressSchema.partial();
