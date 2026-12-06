import { Router } from "express";
import { getDashboard } from "../controllers/admin.controller";
import {
  adminListOrders,
  adminUpdateOrderStatus,
  getOrder,
} from "../controllers/order.controller";
import { listAllPlantsAdmin } from "../controllers/plant.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { isAdmin } from "../middlewares/role.middleware";
import { validate } from "../middlewares/validate.middleware";
import { updateOrderStatusSchema } from "../validators/order.validator";

const router = Router();

// Semua route di sini khusus admin
router.use(authenticate, isAdmin);

router.get("/dashboard", getDashboard);
router.get("/plants", listAllPlantsAdmin); // termasuk yang nonaktif
router.get("/orders", adminListOrders);
router.get("/orders/:id", getOrder);
router.patch(
  "/orders/:id/status",
  validate(updateOrderStatusSchema),
  adminUpdateOrderStatus,
);

export default router;
