import { Router } from "express";
import {
  createPlant,
  deletePlant,
  getPlant,
  listPlants,
  updatePlant,
} from "../controllers/plant.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { isAdmin } from "../middlewares/role.middleware";
import { upload } from "../middlewares/upload.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  createPlantSchema,
  updatePlantSchema,
} from "../validators/plant.validator";

const router = Router();

// Publik
router.get("/", listPlants);
router.get("/:id", getPlant);

// Admin. Kirim sebagai multipart/form-data, field gambar bernama "image".
// upload.single harus sebelum validate supaya field teks sudah terbaca.
router.post(
  "/",
  authenticate,
  isAdmin,
  upload.single("image"),
  validate(createPlantSchema),
  createPlant,
);
router.patch(
  "/:id",
  authenticate,
  isAdmin,
  upload.single("image"),
  validate(updatePlantSchema),
  updatePlant,
);
router.delete("/:id", authenticate, isAdmin, deletePlant);

export default router;
