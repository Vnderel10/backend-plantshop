import { Router } from "express";
import {
  addItem,
  clearCart,
  getCart,
  removeItem,
  updateItem,
} from "../controllers/cart.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  addToCartSchema,
  updateCartItemSchema,
} from "../validators/cart.validator";

const router = Router();

router.use(authenticate);

router.get("/", getCart);
router.post("/", validate(addToCartSchema), addItem);
router.patch("/:id", validate(updateCartItemSchema), updateItem);
router.delete("/:id", removeItem);
router.delete("/", clearCart);

export default router;
