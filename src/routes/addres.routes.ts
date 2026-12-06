import { Router } from "express";
import {
  createAddress,
  deleteAddress,
  listAddresses,
  setDefaultAddress,
  updateAddress,
} from "../controllers/address.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  addressSchema,
  updateAddressSchema,
} from "../validators/addres.validator";

const router = Router();

router.use(authenticate);

router.get("/", listAddresses);
router.post("/", validate(addressSchema), createAddress);
router.patch("/:id", validate(updateAddressSchema), updateAddress);
router.patch("/:id/default", setDefaultAddress);
router.delete("/:id", deleteAddress);

export default router;
