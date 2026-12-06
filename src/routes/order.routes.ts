import { Router } from "express";
import {
  cancelMyOrder,
  checkout,
  completeMyOrder,
  getOrder,
  listMyOrders,
} from "../controllers/order.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { checkoutSchema } from "../validators/order.validator";

const router = Router();

router.use(authenticate);

router.post("/checkout", validate(checkoutSchema), checkout);
router.get("/", listMyOrders);
router.get("/:id", getOrder);
router.patch("/:id/cancel", cancelMyOrder);
router.patch("/:id/complete", completeMyOrder);

export default router;
