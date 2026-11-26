import express from "express";
import {
  ProductIdParamsSchema,
  ProductListQuerySchema,
} from "../../../shared/src/schemas/product.schema.ts";
import { validate } from "../middlewares/validate.middleware.ts";
// Unused in Flows 1-4; kept disabled so customers cannot create/modify/delete products.
// import authMiddleware from "../middlewares/auth.middleware.ts";
import {
  listProducts,
  // createProduct,
  getProduct,
  // replaceProduct,
  // patchProduct,
  // deleteProduct,
} from "../controllers/product.controller.ts";

export const productRouter = express.Router();

// Public routes (catalog browsing)
productRouter.get("/", validate({ query: ProductListQuerySchema }), listProducts);
productRouter.get(
  "/:id",
  validate({ params: ProductIdParamsSchema }),
  getProduct,
);

// SECURITY NOTE: Before uncommenting product write routes, add admin role authorization (403
// for customers, `role` cannot be set via signup) and Zod input validation (no client id or negative stock).
// productRouter.post("/", authMiddleware, createProduct);
// productRouter.put("/:id", authMiddleware, replaceProduct);
// productRouter.patch("/:id", authMiddleware, patchProduct);
// productRouter.delete("/:id", authMiddleware, deleteProduct);
