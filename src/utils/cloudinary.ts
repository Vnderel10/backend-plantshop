import { v2 as cloudinary } from "cloudinary";
import { env } from "../config/env";
import { AppError } from "./appError";

let configured = false;

// Config dijalankan sekali, pas pertama kali butuh upload/hapus
const ensureConfigured = () => {
  if (configured) return;
  if (
    !env.CLOUDINARY_CLOUD_NAME ||
    !env.CLOUDINARY_API_KEY ||
    !env.CLOUDINARY_API_SECRET
  ) {
    throw new AppError("Cloudinary belum dikonfigurasi di file .env", 500);
  }
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  configured = true;
};

export type UploadedImage = { url: string; publicId: string };

export const uploadImage = async (
  buffer: Buffer,
  folder = "plantshop",
): Promise<UploadedImage> => {
  ensureConfigured();
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder,
          resource_type: "image",
          // Batasi lebar maksimal biar hemat storage & bandwidth
          transformation: [{ width: 1200, crop: "limit", quality: "auto" }],
        },
        (err, result) => {
          if (err || !result) return reject(err ?? new Error("Upload gagal"));
          resolve({ url: result.secure_url, publicId: result.public_id });
        },
      )
      .end(buffer);
  });
};

export const deleteImage = async (publicId: string) => {
  ensureConfigured();
  await cloudinary.uploader.destroy(publicId);
};
