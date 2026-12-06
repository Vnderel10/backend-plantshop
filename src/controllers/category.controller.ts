import { asc, count, eq } from "drizzle-orm";
import { db } from "../config/db";
import { categories, plants } from "../config/schema";
import { AppError, asyncHandler } from "../utils/appError";
import { parseId } from "../utils/parseId";
import { sendSuccess } from "../utils/response";
import { slugify } from "../utils/slugify";

const findCategory = async (id: number) => {
  const [category] = await db
    .select()
    .from(categories)
    .where(eq(categories.id, id))
    .limit(1);
  if (!category) throw new AppError("Kategori tidak ditemukan", 404);
  return category;
};

// Publik: daftar kategori + jumlah tanaman aktif di dalamnya
export const listCategories = asyncHandler(async (_req, res) => {
  const rows = await db
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      description: categories.description,
      plantCount: count(plants.id),
    })
    .from(categories)
    .leftJoin(plants, eq(plants.categoryId, categories.id))
    .groupBy(categories.id)
    .orderBy(asc(categories.name));
  sendSuccess(res, rows);
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description } = req.body;

  const [result] = await db
    .insert(categories)
    .values({ name, description, slug: slugify(name) });

  sendSuccess(res, await findCategory(result.insertId), "Kategori dibuat", 201);
});

export const updateCategory = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  await findCategory(id);

  const { name, description } = req.body;
  if (name === undefined && description === undefined) {
    throw new AppError("Tidak ada data yang diubah", 400);
  }

  await db
    .update(categories)
    .set({
      name,
      description,
      ...(name !== undefined ? { slug: slugify(name) } : {}),
    })
    .where(eq(categories.id, id));

  sendSuccess(res, await findCategory(id), "Kategori diperbarui");
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  await findCategory(id);

  // Tanaman di kategori ini tidak ikut terhapus, categoryId-nya jadi kosong
  await db.delete(categories).where(eq(categories.id, id));
  sendSuccess(res, null, "Kategori dihapus");
});
