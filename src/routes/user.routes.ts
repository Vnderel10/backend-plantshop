import { Router } from "express";
import {
  changePassword,
  listUsers,
  updateProfile,
} from "../controllers/user.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { isAdmin } from "../middlewares/role.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  changePasswordSchema,
  updateProfileSchema,
} from "../validators/auth.validator";

const router = Router();

router.use(authenticate);

router.patch("/me", validate(updateProfileSchema), updateProfile);
router.patch("/me/password", validate(changePasswordSchema), changePassword);

// Admin
router.get("/", isAdmin, listUsers);

export default router;
