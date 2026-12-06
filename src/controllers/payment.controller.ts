import { and, eq } from "drizzle-orm";
import { db } from "../config/db";
import { env } from "../config/env";
import { orderItems, orders, users } from "../config/schema";
import {
  createSnapTransaction,
  getTransactionStatus,
  isValidNotification,
  mapStatus,
  type PaymentState,
} from "../services/midtrans.service";
import { AppError, asyncHandler } from "../utils/appError";
import { deleteImage, uploadImage } from "../utils/cloudinary";
import { parseId } from "../utils/parseId";
import { sendSuccess } from "../utils/response";
import { cancelWithRestock } from "./order.controller";

// ---------- Cara lama (transfer manual), dipertahankan ----------

export const paymentInfo = asyncHandler(async (_req, res) => {
  sendSuccess(res, {
    method: "bank_transfer",
    bankName: env.BANK_NAME,
    accountNumber: env.BANK_ACCOUNT_NUMBER,
    accountName: env.BANK_ACCOUNT_NAME,
  });
});

export const uploadProof = asyncHandler(async (req, res) => {
  const orderId = parseId(req.params.orderId, "ID pesanan");
  if (!req.file) throw new AppError("Bukti pembayaran wajib diupload", 400);

  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.userId, req.user!.id)))
    .limit(1);
  if (!order) throw new AppError("Pesanan tidak ditemukan", 404);
  if (order.status !== "pending") {
    throw new AppError("Pesanan ini sudah tidak menunggu pembayaran", 400);
  }

  const image = await uploadImage(req.file.buffer, "plantshop/payment-proofs");

  try {
    await db
      .update(orders)
      .set({ paymentProofUrl: image.url, paymentProofPublicId: image.publicId })
      .where(eq(orders.id, orderId));
  } catch (err) {
    await deleteImage(image.publicId).catch(() => {});
    throw err;
  }

  if (order.paymentProofPublicId) {
    await deleteImage(order.paymentProofPublicId).catch(() => {});
  }

  sendSuccess(
    res,
    { orderId, paymentProofUrl: image.url },
    "Bukti pembayaran terkirim, menunggu konfirmasi admin",
  );
});

export const confirmPayment = asyncHandler(async (req, res) => {
  const orderId = parseId(req.params.orderId, "ID pesanan");

  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order) throw new AppError("Pesanan tidak ditemukan", 404);
  if (order.status !== "pending") {
    throw new AppError("Pesanan ini sudah tidak menunggu pembayaran", 400);
  }
  if (!order.paymentProofUrl) {
    throw new AppError("Customer belum mengupload bukti pembayaran", 400);
  }

  await db
    .update(orders)
    .set({ status: "paid", paidAt: new Date() })
    .where(and(eq(orders.id, orderId), eq(orders.status, "pending")));

  sendSuccess(res, { orderId, status: "paid" }, "Pembayaran dikonfirmasi");
});

// ---------- Midtrans ----------

const loadOwnOrder = async (orderId: number, userId: number) => {
  const [row] = await db
    .select({
      order: orders,
      customerName: users.name,
      customerEmail: users.email,
    })
    .from(orders)
    .innerJoin(users, eq(orders.userId, users.id))
    .where(and(eq(orders.id, orderId), eq(orders.userId, userId)))
    .limit(1);
  if (!row) throw new AppError("Pesanan tidak ditemukan", 404);
  return row;
};

// Terapkan hasil pembayaran ke pesanan (aman dipanggil berulang)
const applyPaymentState = async (
  orderCode: string,
  state: PaymentState,
  grossAmount?: number,
) => {
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.orderCode, orderCode))
    .limit(1);
  if (!order) return;
  if (grossAmount !== undefined && Math.round(grossAmount) !== order.total) return;
  if (order.status !== "pending") return;

  if (state === "paid") {
    await db
      .update(orders)
      .set({ status: "paid", paidAt: new Date() })
      .where(and(eq(orders.id, order.id), eq(orders.status, "pending")));
  } else if (state === "failed") {
    // expire / cancel / deny: batalkan pesanan dan kembalikan stok
    await cancelWithRestock(order.id).catch(() => {});
  }
};

// Customer: buat (atau ambil lagi) link pembayaran Midtrans
export const createPayment = asyncHandler(async (req, res) => {
  const orderId = parseId(req.params.orderId, "ID pesanan");
  const { order, customerName, customerEmail } = await loadOwnOrder(
    orderId,
    req.user!.id,
  );

  if (order.status !== "pending") {
    throw new AppError("Pesanan ini sudah tidak menunggu pembayaran", 400);
  }
  if (order.paymentUrl) {
    sendSuccess(res, { paymentUrl: order.paymentUrl }, "OK");
    return;
  }

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  const snapItems = items.map((i, idx) => ({
    id: String(i.plantId ?? idx),
    name: i.plantName,
    price: i.price,
    quantity: i.quantity,
  }));
  if (order.shippingCost > 0) {
    snapItems.push({
      id: "ONGKIR",
      name: "Ongkir & biaya packing",
      price: order.shippingCost,
      quantity: 1,
    });
  }

  const snap = await createSnapTransaction({
    orderId: order.orderCode,
    grossAmount: order.total,
    items: snapItems,
    customer: {
      name: order.shippingName || customerName,
      email: customerEmail,
      phone: order.shippingPhone,
    },
  });

  await db
    .update(orders)
    .set({ paymentUrl: snap.redirect_url })
    .where(eq(orders.id, order.id));

  sendSuccess(res, { paymentUrl: snap.redirect_url }, "Link pembayaran dibuat");
});

// Customer: cek status langsung ke Midtrans (berguna kalau webhook belum masuk)
export const checkPayment = asyncHandler(async (req, res) => {
  const orderId = parseId(req.params.orderId, "ID pesanan");
  const { order } = await loadOwnOrder(orderId, req.user!.id);

  if (order.status === "pending" && order.paymentUrl) {
    const s = await getTransactionStatus(order.orderCode);
    await applyPaymentState(
      order.orderCode,
      mapStatus(s),
      s.gross_amount ? Number(s.gross_amount) : undefined,
    );
  }

  const [fresh] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  sendSuccess(res, { orderId, status: fresh.status });
});

// Webhook dari Midtrans (tanpa login, diamankan lewat signature)
export const midtransNotification = asyncHandler(async (req, res) => {
  const n = req.body;
  if (!isValidNotification(n)) throw new AppError("Signature tidak valid", 403);

  await applyPaymentState(String(n.order_id), mapStatus(n), Number(n.gross_amount));
  sendSuccess(res, { received: true }, "OK");
});