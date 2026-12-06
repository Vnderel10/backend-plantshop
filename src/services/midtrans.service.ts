import "dotenv/config";
import crypto from "node:crypto";
import { AppError } from "../utils/appError";

const isProd = () => process.env.MIDTRANS_IS_PRODUCTION === "true";
const serverKey = () => process.env.MIDTRANS_SERVER_KEY ?? "";

const snapUrl = () =>
  isProd()
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";
const apiUrl = () =>
  isProd() ? "https://api.midtrans.com/v2" : "https://api.sandbox.midtrans.com/v2";

const authHeader = () => {
  if (!serverKey()) {
    throw new AppError("MIDTRANS_SERVER_KEY belum diisi di .env", 500);
  }
  return "Basic " + Buffer.from(serverKey() + ":").toString("base64");
};

export type SnapItem = { id: string; name: string; price: number; quantity: number };

export type SnapInput = {
  orderId: string;
  grossAmount: number;
  items: SnapItem[];
  customer: { name: string; email: string; phone?: string | null };
};

export async function createSnapTransaction(input: SnapInput) {
  const res = await fetch(snapUrl(), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: authHeader(),
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: input.orderId,
        gross_amount: Math.round(input.grossAmount),
      },
      item_details: input.items.map((i) => ({
        id: i.id,
        name: i.name.slice(0, 50),
        price: Math.round(i.price),
        quantity: i.quantity,
      })),
      customer_details: {
        first_name: input.customer.name,
        email: input.customer.email,
        phone: input.customer.phone ?? undefined,
      },
    }),
  });

  const data: any = await res.json();
  if (!res.ok) {
    throw new AppError(
      `Midtrans: ${JSON.stringify(data.error_messages ?? data)}`,
      502,
    );
  }
  return data as { token: string; redirect_url: string };
}

export async function getTransactionStatus(orderId: string) {
  const res = await fetch(`${apiUrl()}/${encodeURIComponent(orderId)}/status`, {
    headers: { Accept: "application/json", Authorization: authHeader() },
  });
  return (await res.json()) as any;
}

/** Verifikasi webhook: SHA512(order_id + status_code + gross_amount + serverKey) */
export function isValidNotification(n: any): boolean {
  if (!n?.order_id || !n?.status_code || !n?.gross_amount || !n?.signature_key) {
    return false;
  }
  const expected = crypto
    .createHash("sha512")
    .update(`${n.order_id}${n.status_code}${n.gross_amount}${serverKey()}`)
    .digest("hex");
  return expected === n.signature_key;
}

export type PaymentState = "paid" | "pending" | "failed";

export function mapStatus(n: {
  transaction_status?: string;
  fraud_status?: string;
}): PaymentState {
  switch (n?.transaction_status) {
    case "settlement":
      return "paid";
    case "capture":
      return n.fraud_status === "accept" ? "paid" : "pending";
    case undefined:
    case "pending":
      return "pending";
    default: // deny, cancel, expire, failure
      return "failed";
  }
}