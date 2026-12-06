import { and, asc, count, desc, eq, inArray, lte, sql } from "drizzle-orm";
import { db } from "../config/db";
import { orders, plants, users } from "../config/schema";
import { asyncHandler } from "../utils/appError";
import { sendSuccess } from "../utils/response";

const LOW_STOCK_LIMIT = 5;
// Status yang dihitung sebagai pendapatan
const REVENUE_STATUSES = ["paid", "processing", "shipped", "completed"] as const;

export const getDashboard = asyncHandler(async (_req, res) => {
  const [
    [customers],
    [plantCount],
    [orderCount],
    [revenue],
    ordersByStatus,
    lowStock,
    recentOrders,
  ] = await Promise.all([
    db.select({ total: count() }).from(users).where(eq(users.role, "customer")),
    db.select({ total: count() }).from(plants),
    db.select({ total: count() }).from(orders),
    db
      .select({
        total: sql<number>`coalesce(sum(${orders.total}), 0)`.mapWith(Number),
      })
      .from(orders)
      .where(inArray(orders.status, [...REVENUE_STATUSES])),
    db
      .select({ status: orders.status, total: count() })
      .from(orders)
      .groupBy(orders.status),
    db
      .select({
        id: plants.id,
        name: plants.name,
        stock: plants.stock,
        imageUrl: plants.imageUrl,
      })
      .from(plants)
      .where(and(eq(plants.isActive, true), lte(plants.stock, LOW_STOCK_LIMIT)))
      .orderBy(asc(plants.stock))
      .limit(10),
    db
      .select({
        id: orders.id,
        orderCode: orders.orderCode,
        status: orders.status,
        total: orders.total,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .orderBy(desc(orders.id))
      .limit(5),
  ]);

  sendSuccess(res, {
    totalCustomers: customers.total,
    totalPlants: plantCount.total,
    totalOrders: orderCount.total,
    totalRevenue: revenue.total,
    ordersByStatus,
    lowStock,
    recentOrders,
  });
});
