import { and, desc, eq } from "drizzle-orm";
import { db } from "../config/db";
import { cartItems, plants } from "../config/schema";
import { AppError, asyncHandler } from "../utils/appError";
import { parseId } from "../utils/parseId";
import { sendSuccess } from "../utils/response";

const fetchCart = async (userId: number) => {
  const rows = await db
    .select({
      id: cartItems.id,
      plantId: cartItems.plantId,
      quantity: cartItems.quantity,
      name: plants.name,
      price: plants.price,
      stock: plants.stock,
      imageUrl: plants.imageUrl,
      isActive: plants.isActive,
    })
    .from(cartItems)
    .innerJoin(plants, eq(cartItems.plantId, plants.id))
    .where(eq(cartItems.userId, userId))
    .orderBy(desc(cartItems.id));

  const items = rows.map((r) => ({
    ...r,
    subtotal: r.price * r.quantity,
    // false kalau stok sudah berkurang / tanaman dinonaktifkan sejak dimasukkan
    available: r.isActive && r.stock >= r.quantity,
  }));

  return {
    items,
    totalItems: items.reduce((sum, i) => sum + i.quantity, 0),
    subtotal: items.reduce((sum, i) => sum + i.subtotal, 0),
  };
};

export const getCart = asyncHandler(async (req, res) => {
  sendSuccess(res, await fetchCart(req.user!.id));
});

export const addItem = asyncHandler(async (req, res) => {
  const userId = req.user!.id;
  const { plantId, quantity } = req.body;

  const [plant] = await db
    .select({ name: plants.name, stock: plants.stock, isActive: plants.isActive })
    .from(plants)
    .where(eq(plants.id, plantId))
    .limit(1);
  if (!plant || !plant.isActive) throw new AppError("Tanaman tidak ditemukan", 404);

  const [existing] = await db
    .select()
    .from(cartItems)
    .where(and(eq(cartItems.userId, userId), eq(cartItems.plantId, plantId)))
    .limit(1);

  const newQuantity = (existing?.quantity ?? 0) + quantity;
  if (newQuantity > plant.stock) {
    throw new AppError(`Stok ${plant.name} hanya tersisa ${plant.stock}`, 409);
  }

  if (existing) {
    await db
      .update(cartItems)
      .set({ quantity: newQuantity })
      .where(eq(cartItems.id, existing.id));
  } else {
    await db.insert(cartItems).values({ userId, plantId, quantity });
  }

  sendSuccess(res, await fetchCart(userId), "Ditambahkan ke keranjang", 201);
});

export const updateItem = asyncHandler(async (req, res) => {
  const userId = req.user!.id;
  const id = parseId(req.params.id);
  const { quantity } = req.body;

  const [item] = await db
    .select({ id: cartItems.id, name: plants.name, stock: plants.stock })
    .from(cartItems)
    .innerJoin(plants, eq(cartItems.plantId, plants.id))
    .where(and(eq(cartItems.id, id), eq(cartItems.userId, userId)))
    .limit(1);
  if (!item) throw new AppError("Item keranjang tidak ditemukan", 404);

  if (quantity > item.stock) {
    throw new AppError(`Stok ${item.name} hanya tersisa ${item.stock}`, 409);
  }

  await db.update(cartItems).set({ quantity }).where(eq(cartItems.id, id));
  sendSuccess(res, await fetchCart(userId), "Keranjang diperbarui");
});

export const removeItem = asyncHandler(async (req, res) => {
  const userId = req.user!.id;
  const id = parseId(req.params.id);

  const [result] = await db
    .delete(cartItems)
    .where(and(eq(cartItems.id, id), eq(cartItems.userId, userId)));
  if (result.affectedRows === 0) {
    throw new AppError("Item keranjang tidak ditemukan", 404);
  }

  sendSuccess(res, await fetchCart(userId), "Item dihapus dari keranjang");
});

export const clearCart = asyncHandler(async (req, res) => {
  const userId = req.user!.id;
  await db.delete(cartItems).where(eq(cartItems.userId, userId));
  sendSuccess(res, await fetchCart(userId), "Keranjang dikosongkan");
});
