import { z } from "zod";

export const ProductIdParamsSchema = z.object({
  id: z.coerce
    .number({ error: "Invalid product ID" })
    .int("Invalid product ID")
    .positive("Invalid product ID"),
});

export const ProductListQuerySchema = z.object({
  page: z.unknown().optional(),
  limit: z.unknown().optional(),
});

export const CreateProductSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  price: z.number().nonnegative(),
  discountPercentage: z.number().min(0).max(100).optional(),
  taxPercentage: z.number().min(0).max(100).optional(),
  rating: z.number().min(0).max(5),
  stock: z.number().int().nonnegative(),
  brand: z.string().trim().min(1),
  category: z.string().trim().min(1),
  thumbnail: z.string().trim().min(1),
  images: z.array(z.string().trim().min(1)).min(1),
});

export const UpdateProductSchema = CreateProductSchema.partial();
