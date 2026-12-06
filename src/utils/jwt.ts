import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";
import { env } from "../config/env";

export type AuthPayload = {
  id: number;
  role: "admin" | "customer";
};

export const signToken = (payload: AuthPayload) =>
  jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  });

export const verifyToken = (token: string): AuthPayload => {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  if (typeof decoded === "string") throw new Error("Payload token tidak valid");
  return { id: Number(decoded.id), role: decoded.role };
};
