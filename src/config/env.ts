import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(3000),
  CLIENT_URL: z.string().default("http://localhost:5173"),

  DB_HOST: z.string().min(1, "DB_HOST wajib diisi"),
  DB_PORT: z.coerce.number().default(3306),
  DB_USER: z.string().min(1, "DB_USER wajib diisi"),
  DB_PASSWORD: z.string().default(""),
  DB_NAME: z.string().min(1, "DB_NAME wajib diisi"),
    DB_SSL: z.enum(["true", "false"]).default("false"),
  DB_SSL_CA: z.string().default(""),

  JWT_SECRET: z.string().min(16, "JWT_SECRET minimal 16 karakter"),
  JWT_EXPIRES_IN: z.string().default("7d"),

  // Boleh kosong dulu, baru error pas upload gambar
  CLOUDINARY_CLOUD_NAME: z.string().default(""),
  CLOUDINARY_API_KEY: z.string().default(""),
  CLOUDINARY_API_SECRET: z.string().default(""),

  SHIPPING_FLAT_COST: z.coerce.number().int().min(0).default(20000),
  PACKING_FEE: z.coerce.number().int().min(0).default(5000),

  BANK_NAME: z.string().default(""),
  BANK_ACCOUNT_NUMBER: z.string().default(""),
  BANK_ACCOUNT_NAME: z.string().default(""),

  ADMIN_NAME: z.string().default("Admin Plantshop"),
  ADMIN_EMAIL: z.string().optional(),
  ADMIN_PASSWORD: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Isi .env belum benar:");
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsed.data;
