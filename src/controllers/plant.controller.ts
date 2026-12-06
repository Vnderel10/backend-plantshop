import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  gte,
  like,
  lte,
  or,
} from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { db } from "../config/db";
import { categories, plants } from "../config/schema";
import { AppError, asyncHandler } from "../utils/appError";
import { deleteImage, uploadImage } from "../utils/cloudinary";
import type { UploadedImage } from "../utils/cloudinary";
import { buildMeta, getPagination } from "../utils/pagination";
import { parseId } from "../utils/parseId";
import { sendSuccess } from "../utils/response";
import { listPlantsQuery } from "../validators/plant.validator";

// imagePublicId nggak perlu dikirim ke client
const { imagePublicId: _omit, ...plantColumns } = getTableColumns(plants);

const assertCategoryExists = async (id: number) => {
  const [category] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.id, id))
    .limit(1);
  if (!category) throw new AppError("Kategori tidak ditemukan", 404);
};

const findPlant = async (id: number) => {
  const [plant] = await db.select().from(plants).where(eq(plants.id, id)).limit(1);
  if (!plant) throw new AppError("Tanaman tidak ditemukan", 404);
  return plant;
};

const getPlantDetail = async (id: number) => {
  const [plant] = await db
    .select({ ...plantColumns, categoryName: categories.name })
    .from(plants)
    .leftJoin(categories, eq(plants.categoryId, categories.id))
    .where(eq(plants.id, id))
    .limit(1);
  return plant;
};

// Satu logika list dipakai dua endpoint: publik (aktif saja) dan admin (semua)
const buildListHandler = (includeInactive: boolean) =>
  asyncHandler(async (req, res) => {
    const q = listPlantsQuery.parse(req.query);
    const { page, limit, offset } = getPagination(q);

    const conditions: (SQL | undefined)[] = [];
    if (!includeInactive) conditions.push(eq(plants.isActive, true));
    if (q.search) {
      const term = `%${q.search}%`;
      conditions.push(or(like(plants.name, term), like(plants.latinName, term)));
    }
    if (q.categoryId) conditions.push(eq(plants.categoryId, q.categoryId));
    if (q.careLevel) conditions.push(eq(plants.careLevel, q.careLevel));
    if (q.lightNeeds) conditions.push(eq(plants.lightNeeds, q.lightNeeds));
    if (q.minPrice !== undefined) conditions.push(gte(plants.price, q.minPrice));
    if (q.maxPrice !== undefined) conditions.push(lte(plants.price, q.maxPrice));
    const where = and(...conditions);

    const orderBy = {
      newest: desc(plants.createdAt),
      price_asc: asc(plants.price),
      price_desc: desc(plants.price),
      name: asc(plants.name),
    }[q.sort];

    const [rows, [{ total }]] = await Promise.all([
      db
        .select({ ...plantColumns, categoryName: categories.name })
        .from(plants)
        .leftJoin(categories, eq(plants.categoryId, categories.id))
        .where(where)
        .orderBy(orderBy, desc(plants.id))
        .limit(limit)
        .offset(offset),
      db.select({ total: count() }).from(plants).where(where),
    ]);

    sendSuccess(res, rows, "OK", 200, buildMeta(page, limit, total));
  });

export const listPlants = buildListHandler(false);
export const listAllPlantsAdmin = buildListHandler(true);

export const getPlant = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const plant = await getPlantDetail(id);
  if (!plant || !plant.isActive) throw new AppError("Tanaman tidak ditemukan", 404);
  sendSuccess(res, plant);
});

export const createPlant = asyncHandler(async (req, res) => {
  const data = req.body;
  if (data.categoryId) await assertCategoryExists(data.categoryId);

  let image: UploadedImage | undefined;
  if (req.file) image = await uploadImage(req.file.buffer, "plantshop/plants");

  try {
    const [result] = await db.insert(plants).values({
      ...data,
      imageUrl: image?.url,
      imagePublicId: image?.publicId,
    });
    sendSuccess(res, await getPlantDetail(result.insertId), "Tanaman ditambahkan", 201);
  } catch (err) {
    // Insert gagal: gambar yang barusan diupload jangan jadi sampah
    if (image) await deleteImage(image.publicId).catch(() => {});
    throw err;
  }
});

export const updatePlant = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const existing = await findPlant(id);

  const data = req.body;
  if (data.categoryId) await assertCategoryExists(data.categoryId);

  let image: UploadedImage | undefined;
  if (req.file) image = await uploadImage(req.file.buffer, "plantshop/plants");

  const changes = {
    ...data,
    ...(image ? { imageUrl: image.url, imagePublicId: image.publicId } : {}),
  };
  if (Object.keys(changes).length === 0) {
    throw new AppError("Tidak ada data yang diubah", 400);
  }

  try {
    await db.update(plants).set(changes).where(eq(plants.id, id));
  } catch (err) {
    if (image) await deleteImage(image.publicId).catch(() => {});
    throw err;
  }

  // Gambar lama dihapus setelah update berhasil
  if (image && existing.imagePublicId) {
    await deleteImage(existing.imagePublicId).catch(() => {});
  }

  sendSuccess(res, await getPlantDetail(id), "Tanaman diperbarui");
});

export const deletePlant = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const existing = await findPlant(id);

  // Riwayat pesanan aman: nama & harga sudah disalin ke order_items
  await db.delete(plants).where(eq(plants.id, id));
  if (existing.imagePublicId) {
    await deleteImage(existing.imagePublicId).catch(() => {});
  }

  sendSuccess(res, null, "Tanaman dihapus");
});
