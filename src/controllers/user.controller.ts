import { and, count, desc, eq, like, or } from "drizzle-orm";
import { db } from "../config/db";
import { publicUserColumns, users } from "../config/schema";
import { AppError, asyncHandler } from "../utils/appError";
import { buildMeta, getPagination, paginationQuery } from "../utils/pagination";
import { comparePassword, hashPassword } from "../utils/password";
import { sendSuccess } from "../utils/response";
import { z } from "zod";

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  if (name === undefined && phone === undefined) {
    throw new AppError("Tidak ada data yang diubah", 400);
  }

  const userId = req.user!.id;
  await db.update(users).set({ name, phone }).where(eq(users.id, userId));

  const [user] = await db
    .select(publicUserColumns)
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  sendSuccess(res, user, "Profil diperbarui");
});

export const changePassword = asyncHandler(async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  const userId = req.user!.id;

  const [user] = await db
    .select({ password: users.password })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!user) throw new AppError("User tidak ditemukan", 404);

  if (!(await comparePassword(oldPassword, user.password))) {
    throw new AppError("Password lama salah", 400);
  }

  await db
    .update(users)
    .set({ password: await hashPassword(newPassword) })
    .where(eq(users.id, userId));
  sendSuccess(res, null, "Password berhasil diubah");
});

// Khusus admin: daftar user
const listUsersQuery = paginationQuery.extend({
  search: z.string().trim().optional(),
});

export const listUsers = asyncHandler(async (req, res) => {
  const q = listUsersQuery.parse(req.query);
  const { page, limit, offset } = getPagination(q);

  const term = q.search ? `%${q.search}%` : undefined;
  const where = and(
    term ? or(like(users.name, term), like(users.email, term)) : undefined,
  );

  const [rows, [{ total }]] = await Promise.all([
    db
      .select(publicUserColumns)
      .from(users)
      .where(where)
      .orderBy(desc(users.id))
      .limit(limit)
      .offset(offset),
    db.select({ total: count() }).from(users).where(where),
  ]);

  sendSuccess(res, rows, "OK", 200, buildMeta(page, limit, total));
});
