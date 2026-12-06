import { Router } from "express";
import addresRoutes from "./addres.routes";
import adminRoutes from "./admin.routes";
import authRoutes from "./auth.routes";
import cartRoutes from "./cart.routes";
import categoryRoutes from "./category.routes";
import orderRoutes from "./order.routes";
import paymentRoutes from "./payment.routes";
import plantRoutes from "./plant.routes";
import userRoutes from "./user.routes";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ success: true, message: "API Plantshop jalan" });
});

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/addresses", addresRoutes);
router.use("/categories", categoryRoutes);
router.use("/plants", plantRoutes);
router.use("/cart", cartRoutes);
router.use("/orders", orderRoutes);
router.use("/payments", paymentRoutes);
router.use("/admin", adminRoutes);

export default router;
