import { randomBytes } from "node:crypto";
import {
  and,
  count,
  desc,
  eq,
  getTableColumns,
  gte,
  inArray,
  like,
  ne,
  sql,
} from "drizzle-orm";
import { db } from "../config/db";
import { env } from "../config/env";
import {
  addresses,
  cartItems,
  orderItems,
  orders,
  orderStatuses,
  plants,
  users,
} from "../config/schema";
import { AppError, asyncHandler } from "../utils/appError";
import { buildMeta, getPagination } from "../utils/pagination";
import { parseId } from "../utils/parseId";
import { sendSuccess } from "../utils/response";
import { orderListQuery } from "../validators/order.validator";

type OrderStatus = (typeof orderStatuses)[number];

// Alur status yang boleh dilewati admin
const transitions: Record<OrderStatus, OrderStatus[]> = {
  pending: ["paid", "cancelled"],
  paid: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["completed"],
  completed: [],
  cancelled: [],
};

const CANCELLABLE: OrderStatus[] = ["pending", "paid", "processing"];

const generateOrderCode = () => {
  const d = new Date();
  const ymd = [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("");
  return `PLT-${ymd}-${randomBytes(3).toString("hex").toUpperCase()}`;
};

const getOrderWithItems = async (orderId: number) => {
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order) return null;
  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));
  return { ...order, items };
};

// Batalkan pesanan + kembalikan stok, semuanya dalam satu transaksi
export const cancelWithRestock = async (orderId: number) => {
  await db.transaction(async (tx) => {
    // Update bersyarat: kalau sudah dibatalkan duluan, stok nggak dikembalikan dua kali
    const [result] = await tx
      .update(orders)
      .set({ status: "cancelled" })
      .where(and(eq(orders.id, orderId), inArray(orders.status, CANCELLABLE)));
    if (result.affectedRows === 0) {
      throw new AppError("Pesanan ini tidak bisa dibatalkan", 409);
    }

    const items = await tx
      .select({ plantId: orderItems.plantId, quantity: orderItems.quantity })
      .from(orderItems)
      .where(eq(orderItems.orderId, orderId));

    for (const item of items) {
      if (item.plantId) {
        await tx
          .update(plants)
          .set({ stock: sql`${plants.stock} + ${item.quantity}` })
          .where(eq(plants.id, item.plantId));
      }
    }
  });
};

// ---------- CUSTOMER ----------

export const checkout = asyncHandler(async (req, res) => {
  const userId = req.user!.id;
  const { addressId, courier, note } = req.body;

  // Semua langkah di dalam satu transaksi: kalau satu gagal, semuanya dibatalkan
  const orderId = await db.transaction(async (tx) => {
    const [address] = await tx
      .select()
      .from(addresses)
      .where(and(eq(addresses.id, addressId), eq(addresses.userId, userId)))
      .limit(1);
    if (!address) throw new AppError("Alamat pengiriman tidak ditemukan", 404);

    const items = await tx
      .select({
        plantId: cartItems.plantId,
        quantity: cartItems.quantity,
        name: plants.name,
        price: plants.price,
        imageUrl: plants.imageUrl,
        isActive: plants.isActive,
      })
      .from(cartItems)
      .innerJoin(plants, eq(cartItems.plantId, plants.id))
      .where(eq(cartItems.userId, userId));
    if (items.length === 0) throw new AppError("Keranjang masih kosong", 400);

    // Kurangi stok. Syarat stock >= qty di WHERE mencegah stok jadi minus
    // walaupun ada dua orang checkout barengan.
    for (const item of items) {
      if (!item.isActive) {
        throw new AppError(`${item.name} sudah tidak dijual`, 409);
      }
      const [result] = await tx
        .update(plants)
        .set({ stock: sql`${plants.stock} - ${item.quantity}` })
        .where(and(eq(plants.id, item.plantId), gte(plants.stock, item.quantity)));
      if (result.affectedRows === 0) {
        throw new AppError(`Stok ${item.name} tidak cukup`, 409);
      }
    }

    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const shippingCost = env.SHIPPING_FLAT_COST + env.PACKING_FEE;

    const shippingAddress = [
      address.fullAddress,
      address.district,
      address.city,
      `${address.province} ${address.postalCode}`,
    ]
      .filter(Boolean)
      .join(", ");

    const [orderResult] = await tx.insert(orders).values({
      orderCode: generateOrderCode(),
      userId,
      shippingName: address.recipientName,
      shippingPhone: address.phone,
      shippingAddress,
      courier,
      note,
      subtotal,
      shippingCost,
      total: subtotal + shippingCost,
    });
    const newOrderId = orderResult.insertId;

    await tx.insert(orderItems).values(
      items.map((i) => ({
        orderId: newOrderId,
        plantId: i.plantId,
        plantName: i.name,
        price: i.price,
        quantity: i.quantity,
        imageUrl: i.imageUrl,
      })),
    );

    await tx.delete(cartItems).where(eq(cartItems.userId, userId));
    return newOrderId;
  });

  sendSuccess(
    res,
    {
      order: await getOrderWithItems(orderId),
      payment: {
        method: "bank_transfer",
        bankName: env.BANK_NAME,
        accountNumber: env.BANK_ACCOUNT_NUMBER,
        accountName: env.BANK_ACCOUNT_NAME,
      },
    },
    "Pesanan berhasil dibuat, silakan lakukan pembayaran",
    201,
  );
});

export const listMyOrders = asyncHandler(async (req, res) => {
  const userId = req.user!.id;
  const q = orderListQuery.parse(req.query);
  const { page, limit, offset } = getPagination(q);

  const where = and(
    eq(orders.userId, userId),
    q.status ? eq(orders.status, q.status) : undefined,
  );

  const [rows, [{ total }]] = await Promise.all([
    db
      .select()
      .from(orders)
      .where(where)
      .orderBy(desc(orders.id))
      .limit(limit)
      .offset(offset),
    db.select({ total: count() }).from(orders).where(where),
  ]);

  sendSuccess(res, rows, "OK", 200, buildMeta(page, limit, total));
});

// Dipakai customer (pesanan sendiri) dan admin (pesanan siapa saja)
export const getOrder = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const order = await getOrderWithItems(id);

  if (!order || (req.user!.role !== "admin" && order.userId !== req.user!.id)) {
    throw new AppError("Pesanan tidak ditemukan", 404);
  }
  sendSuccess(res, order);
});

export const cancelMyOrder = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, id), eq(orders.userId, req.user!.id)))
    .limit(1);
  if (!order) throw new AppError("Pesanan tidak ditemukan", 404);

  if (order.status !== "pending") {
    throw new AppError("Hanya pesanan yang belum dibayar yang bisa dibatalkan", 400);
  }
  if (order.paymentProofUrl) {
    throw new AppError(
      "Bukti bayar sudah diupload dan sedang dicek admin, hubungi admin untuk pembatalan",
      400,
    );
  }

  await cancelWithRestock(id);
  sendSuccess(res, await getOrderWithItems(id), "Pesanan dibatalkan");
});

// Customer menandai pesanan sudah diterima
export const completeMyOrder = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, id), eq(orders.userId, req.user!.id)))
    .limit(1);
  if (!order) throw new AppError("Pesanan tidak ditemukan", 404);
  if (order.status !== "shipped") {
    throw new AppError("Pesanan belum dalam status dikirim", 400);
  }

  await db.update(orders).set({ status: "completed" }).where(eq(orders.id, id));
  sendSuccess(res, await getOrderWithItems(id), "Pesanan selesai");
});

// ---------- ADMIN ----------

export const adminListOrders = asyncHandler(async (req, res) => {
  const q = orderListQuery.parse(req.query);
  const { page, limit, offset } = getPagination(q);

  const where = and(
    q.status ? eq(orders.status, q.status) : undefined,
    q.search ? like(orders.orderCode, `%${q.search}%`) : undefined,
  );

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        ...getTableColumns(orders),
        customerName: users.name,
        customerEmail: users.email,
      })
      .from(orders)
      .innerJoin(users, eq(orders.userId, users.id))
      .where(where)
      .orderBy(desc(orders.id))
      .limit(limit)
      .offset(offset),
    db.select({ total: count() }).from(orders).where(where),
  ]);

  sendSuccess(res, rows, "OK", 200, buildMeta(page, limit, total));
});

export const adminUpdateOrderStatus = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const { status, courier, trackingNumber } = req.body as {
    status: OrderStatus;
    courier?: string;
    trackingNumber?: string;
  };

  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!order) throw new AppError("Pesanan tidak ditemukan", 404);

  if (!transitions[order.status].includes(status)) {
    throw new AppError(
      `Status tidak bisa diubah dari "${order.status}" ke "${status}"`,
      400,
    );
  }

  if (status === "cancelled") {
    await cancelWithRestock(id);
  } else {
    await db
      .update(orders)
      .set({
        status,
        ...(courier ? { courier } : {}),
        ...(trackingNumber ? { trackingNumber } : {}),
        ...(status === "paid" ? { paidAt: new Date() } : {}),
      })
      .where(and(eq(orders.id, id), ne(orders.status, "cancelled")));
  }

  sendSuccess(res, await getOrderWithItems(id), "Status pesanan diperbarui");
});
