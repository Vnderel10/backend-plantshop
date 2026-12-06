import { Router } from "express";
import {
  checkPayment,
  confirmPayment,
  createPayment,
  midtransNotification,
  paymentInfo,
  uploadProof,
} from "../controllers/payment.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { isAdmin } from "../middlewares/role.middleware";
import { upload } from "../middlewares/upload.middleware";

const router = Router();

// Webhook Midtrans: harus SEBELUM authenticate (Midtrans tidak punya token login)
router.post("/midtrans/notification", midtransNotification);

router.use(authenticate);

router.get("/info", paymentInfo);
router.post("/:orderId/pay", createPayment);
router.post("/:orderId/check", checkPayment);
router.post("/:orderId/proof", upload.single("proof"), uploadProof);

// Admin
router.patch("/:orderId/confirm", isAdmin, confirmPayment);

export default router;