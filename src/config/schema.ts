import {
  boolean,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

// Nilai enum dipakai ulang di validator, jadi cukup diubah di sini
export const careLevels = ["mudah", "sedang", "susah"] as const;
export const lightLevels = ["teduh", "setengah", "full_sun"] as const;
export const orderStatuses = [
  "pending",
  "paid",
  "processing",
  "shipped",
  "completed",
  "cancelled",
] as const;

// ---------- USERS ----------
export const users = mysqlTable("users", {
  id: int("id").primaryKey().autoincrement(),
  name: varchar("name", { length: 100 }).notNull(),
  email: varchar("email", { length: 150 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 20 }),
  role: mysqlEnum("role", ["admin", "customer"]).notNull().default("customer"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
});

// Kolom aman buat dikirim ke client (tanpa password)
export const publicUserColumns = {
  id: users.id,
  name: users.name,
  email: users.email,
  phone: users.phone,
  role: users.role,
  createdAt: users.createdAt,
};

// ---------- ADDRESSES ----------
export const addresses = mysqlTable("addresses", {
  id: int("id").primaryKey().autoincrement(),
  userId: int("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  label: varchar("label", { length: 50 }).notNull().default("Rumah"),
  recipientName: varchar("recipient_name", { length: 100 }).notNull(),
  phone: varchar("phone", { length: 20 }).notNull(),
  province: varchar("province", { length: 100 }).notNull(),
  city: varchar("city", { length: 100 }).notNull(),
  district: varchar("district", { length: 100 }),
  postalCode: varchar("postal_code", { length: 10 }).notNull(),
  fullAddress: text("full_address").notNull(),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
});

// ---------- CATEGORIES ----------
export const categories = mysqlTable("categories", {
  id: int("id").primaryKey().autoincrement(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  description: varchar("description", { length: 255 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- PLANTS (produk) ----------
export const plants = mysqlTable("plants", {
  id: int("id").primaryKey().autoincrement(),
  categoryId: int("category_id").references(() => categories.id, {
    onDelete: "set null",
  }),
  name: varchar("name", { length: 150 }).notNull(),
  latinName: varchar("latin_name", { length: 150 }),
  description: text("description"),
  price: int("price").notNull(),
  stock: int("stock").notNull().default(0),
  size: varchar("size", { length: 30 }),
  careLevel: mysqlEnum("care_level", careLevels),
  lightNeeds: mysqlEnum("light_needs", lightLevels),
  wateringFreq: varchar("watering_freq", { length: 60 }),
  weightGram: int("weight_gram").notNull().default(500),
  imageUrl: varchar("image_url", { length: 500 }),
  imagePublicId: varchar("image_public_id", { length: 255 }),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
});

// ---------- CART ----------
export const cartItems = mysqlTable(
  "cart_items",
  {
    id: int("id").primaryKey().autoincrement(),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    plantId: int("plant_id")
      .notNull()
      .references(() => plants.id, { onDelete: "cascade" }),
    quantity: int("quantity").notNull().default(1),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (t) => [uniqueIndex("uniq_cart_user_plant").on(t.userId, t.plantId)],
);

// ---------- ORDERS ----------
export const orders = mysqlTable("orders", {
  id: int("id").primaryKey().autoincrement(),
  orderCode: varchar("order_code", { length: 30 }).notNull().unique(),
  userId: int("user_id")
    .notNull()
    .references(() => users.id),
  status: mysqlEnum("status", orderStatuses).notNull().default("pending"),

  // Snapshot alamat saat checkout (biar aman kalau alamat diubah/dihapus)
  shippingName: varchar("shipping_name", { length: 100 }).notNull(),
  shippingPhone: varchar("shipping_phone", { length: 20 }).notNull(),
  shippingAddress: text("shipping_address").notNull(),
  courier: varchar("courier", { length: 50 }),
  trackingNumber: varchar("tracking_number", { length: 100 }),
  note: varchar("note", { length: 255 }),

  subtotal: int("subtotal").notNull(),
  shippingCost: int("shipping_cost").notNull().default(0),
  total: int("total").notNull(),

  paymentMethod: varchar("payment_method", { length: 30 })
    .notNull()
    .default("bank_transfer"),
  paymentProofUrl: varchar("payment_proof_url", { length: 500 }),
  paymentProofPublicId: varchar("payment_proof_public_id", { length: 255 }),
  // Link pembayaran Midtrans (Snap redirect URL)
  paymentUrl: varchar("payment_url", { length: 500 }),
  paidAt: timestamp("paid_at"),

  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
});

export const orderItems = mysqlTable("order_items", {
  id: int("id").primaryKey().autoincrement(),
  orderId: int("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  plantId: int("plant_id").references(() => plants.id, { onDelete: "set null" }),
  // Snapshot nama & harga saat beli
  plantName: varchar("plant_name", { length: 150 }).notNull(),
  price: int("price").notNull(),
  quantity: int("quantity").notNull(),
  imageUrl: varchar("image_url", { length: 500 }),
});