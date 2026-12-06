import { eq } from "drizzle-orm";
import { db } from "../config/db";
import { publicUserColumns, users } from "../config/schema";
import { AppError, asyncHandler } from "../utils/appError";
import { signToken } from "../utils/jwt";
import { comparePassword, hashPassword } from "../utils/password";
import { sendSuccess } from "../utils/response";

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (existing) throw new AppError("Email sudah terdaftar", 409);

  const [result] = await db.insert(users).values({
    name,
    email,
    phone,
    password: await hashPassword(password),
  });

  const [user] = await db
    .select(publicUserColumns)
    .from(users)
    .where(eq(users.id, result.insertId))
    .limit(1);

  const token = signToken({ id: user.id, role: user.role });
  sendSuccess(res, { user, token }, "Registrasi berhasil", 201);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const [found] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  // Pesan sengaja sama biar orang nggak bisa menebak email mana yang terdaftar
  if (!found || !(await comparePassword(password, found.password))) {
    throw new AppError("Email atau password salah", 401);
  }

  const { password: _password, ...user } = found;
  const token = signToken({ id: user.id, role: user.role });
  sendSuccess(res, { user, token }, "Login berhasil");
});

export const me = asyncHandler(async (req, res) => {
  const [user] = await db
    .select(publicUserColumns)
    .from(users)
    .where(eq(users.id, req.user!.id))
    .limit(1);
  if (!user) throw new AppError("User tidak ditemukan", 404);

  sendSuccess(res, user);
});
