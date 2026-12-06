import { eq } from "drizzle-orm";
import { db } from "../config/db";
import { env } from "../config/env";
import { categories, users } from "../config/schema";
import { hashPassword } from "../utils/password";
import { slugify } from "../utils/slugify";

const defaultCategories = [
  "Indoor",
  "Outdoor",
  "Sukulen & Kaktus",
  "Tanaman Hias Daun",
  "Tanaman Buah",
  "Bibit",
  "Pot & Media Tanam",
  "Pupuk & Perawatan",
];

const seed = async () => {
  // Admin pertama
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
    throw new Error("Isi ADMIN_EMAIL dan ADMIN_PASSWORD di .env dulu");
  }
  const adminEmail = env.ADMIN_EMAIL.toLowerCase();

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, adminEmail))
    .limit(1);

  if (existing) {
    console.log(`Admin ${adminEmail} sudah ada, dilewati`);
  } else {
    await db.insert(users).values({
      name: env.ADMIN_NAME,
      email: adminEmail,
      password: await hashPassword(env.ADMIN_PASSWORD),
      role: "admin",
    });
    console.log(`Admin dibuat: ${adminEmail}`);
  }

  // Kategori awal (yang sudah ada dilewati)
  for (const name of defaultCategories) {
    const slug = slugify(name);
    const [found] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, slug))
      .limit(1);
    if (!found) {
      await db.insert(categories).values({ name, slug });
      console.log(`Kategori dibuat: ${name}`);
    }
  }
};

seed()
  .then(() => {
    console.log("Seed selesai");
    process.exit(0);
  })
  .catch((err) => {
    console.error("Seed gagal:", err);
    process.exit(1);
  });
