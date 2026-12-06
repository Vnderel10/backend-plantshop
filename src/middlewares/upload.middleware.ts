import multer from "multer";
import { AppError } from "../utils/appError";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

// File disimpan di memory sementara, langsung dikirim ke Cloudinary
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_TYPES.includes(file.mimetype)) {
      return cb(new AppError("File harus berupa gambar JPG, PNG, atau WEBP", 400));
    }
    cb(null, true);
  },
});
