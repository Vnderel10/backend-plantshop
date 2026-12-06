import { z } from "zod";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .email("Format email tidak valid");

// bcrypt cuma membaca 72 karakter pertama, jadi dibatasi segitu
const password = z
  .string()
  .min(6, "Password minimal 6 karakter")
  .max(72, "Password maksimal 72 karakter");

const phone = z.string().trim().min(8, "Nomor HP terlalu pendek").max(20);

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(100),
  email,
  password,
  phone: phone.optional(),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password wajib diisi"),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: phone.optional(),
});

export const changePasswordSchema = z.object({
  oldPassword: z.string().min(1, "Password lama wajib diisi"),
  newPassword: password,
});
