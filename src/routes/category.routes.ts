import { Router } from "express";
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from "../controllers/category.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { isAdmin } from "../middlewares/role.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  categorySchema,
  updateCategorySchema,
} from "../validators/category.validator";

const router = Router();

// Publik
router.get("/", listCategories);

// Admin
router.post("/", authenticate, isAdmin, validate(categorySchema), createCategory);
router.patch(
  "/:id",
  authenticate,
  isAdmin,
  validate(updateCategorySchema),
  updateCategory,
);
router.delete("/:id", authenticate, isAdmin, deleteCategory);

export default router;
