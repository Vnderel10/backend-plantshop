import { and, count, desc, eq } from "drizzle-orm";
import { db } from "../config/db";
import { addresses } from "../config/schema";
import { AppError, asyncHandler } from "../utils/appError";
import { parseId } from "../utils/parseId";
import { sendSuccess } from "../utils/response";

const findOwnAddress = async (id: number, userId: number) => {
  const [address] = await db
    .select()
    .from(addresses)
    .where(and(eq(addresses.id, id), eq(addresses.userId, userId)))
    .limit(1);
  if (!address) throw new AppError("Alamat tidak ditemukan", 404);
  return address;
};

export const listAddresses = asyncHandler(async (req, res) => {
  const rows = await db
    .select()
    .from(addresses)
    .where(eq(addresses.userId, req.user!.id))
    .orderBy(desc(addresses.isDefault), desc(addresses.id));
  sendSuccess(res, rows);
});

export const createAddress = asyncHandler(async (req, res) => {
  const userId = req.user!.id;
  const data = req.body;

  const newId = await db.transaction(async (tx) => {
    const [{ total }] = await tx
      .select({ total: count() })
      .from(addresses)
      .where(eq(addresses.userId, userId));

    // Alamat pertama otomatis jadi default
    const makeDefault = total === 0 || data.isDefault === true;
    if (makeDefault) {
      await tx
        .update(addresses)
        .set({ isDefault: false })
        .where(eq(addresses.userId, userId));
    }

    const [result] = await tx.insert(addresses).values({
      ...data,
      label: data.label ?? "Rumah",
      userId,
      isDefault: makeDefault,
    });
    return result.insertId;
  });

  const created = await findOwnAddress(newId, userId);
  sendSuccess(res, created, "Alamat ditambahkan", 201);
});

export const updateAddress = asyncHandler(async (req, res) => {
  const userId = req.user!.id;
  const id = parseId(req.params.id);
  await findOwnAddress(id, userId);

  const { isDefault, ...changes } = req.body;
  if (Object.keys(changes).length === 0 && isDefault !== true) {
    throw new AppError("Tidak ada data yang diubah", 400);
  }

  await db.transaction(async (tx) => {
    if (isDefault === true) {
      await tx
        .update(addresses)
        .set({ isDefault: false })
        .where(eq(addresses.userId, userId));
    }
    await tx
      .update(addresses)
      .set({ ...changes, ...(isDefault === true ? { isDefault: true } : {}) })
      .where(eq(addresses.id, id));
  });

  sendSuccess(res, await findOwnAddress(id, userId), "Alamat diperbarui");
});

export const setDefaultAddress = asyncHandler(async (req, res) => {
  const userId = req.user!.id;
  const id = parseId(req.params.id);
  await findOwnAddress(id, userId);

  await db.transaction(async (tx) => {
    await tx
      .update(addresses)
      .set({ isDefault: false })
      .where(eq(addresses.userId, userId));
    await tx.update(addresses).set({ isDefault: true }).where(eq(addresses.id, id));
  });

  sendSuccess(res, await findOwnAddress(id, userId), "Alamat utama diganti");
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const userId = req.user!.id;
  const id = parseId(req.params.id);
  const address = await findOwnAddress(id, userId);

  await db.transaction(async (tx) => {
    await tx.delete(addresses).where(eq(addresses.id, id));

    // Kalau yang dihapus alamat utama, alamat terbaru lainnya naik jadi utama
    if (address.isDefault) {
      const [next] = await tx
        .select({ id: addresses.id })
        .from(addresses)
        .where(eq(addresses.userId, userId))
        .orderBy(desc(addresses.id))
        .limit(1);
      if (next) {
        await tx
          .update(addresses)
          .set({ isDefault: true })
          .where(eq(addresses.id, next.id));
      }
    }
  });

  sendSuccess(res, null, "Alamat dihapus");
});
