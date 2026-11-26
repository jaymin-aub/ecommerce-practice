import { z } from "zod";

// z.object({ ... }) defines a schema for a JSON object.
// By default in Zod, any extra keys not listed inside z.object() are silently STRIPPED.
export const AddressSchema = z.object({
  // z.string() requires a string -> .trim() removes surrounding whitespace -> .min(1) rejects "" or "   "
  address: z.string().trim().min(1),
  city: z.string().trim().min(1),
  state: z.string().trim().min(1),
  postalCode: z.string().trim().min(1),
});

export const CompanySchema = z.object({
  name: z.string().trim().min(1),
  department: z.string().trim().min(1),
  title: z.string().trim().min(1),
});

export const SignupSchema = z.object({
  email: z
    // Custom error shown if email is missing or not a string (e.g. undefined or 123)
    .string({ error: "Email is required" })
    // Transforms the validated string before passing it forward
    .trim()
    .toLowerCase()
    // .pipe(...) passes the trimmed, lowercased string into a second validator (z.email in Zod v4)
    .pipe(
      z.email("Invalid email format. Please provide a valid email address."),
    ),
  password: z
    .string({ error: "Password is required" })
    // Rejects passwords shorter than 6 characters with a custom message
    .min(6, "Password must be at least 6 characters"),
  // .optional() allows the field to be omitted or undefined (still validated if present)
  username: z.string().trim().min(1).optional(),
  firstName: z.string().trim().min(1).optional(),
  lastName: z.string().trim().min(1).optional(),
  // .int() rejects decimals (e.g. 25.5); .nonnegative() rejects values < 0
  age: z.number().int().nonnegative().optional(),
  gender: z.string().trim().min(1).optional(),
  // Nested object schemas validate nested fields and strip unknown nested keys too
  address: AddressSchema.optional(),
  company: CompanySchema.optional(),
});

export const LoginSchema = z
  .object({
    email: z.string().trim().min(1).optional(),
    username: z.string().trim().min(1).optional(),
    password: z
      .string({ error: "Password is required" })
      .min(1, "Password is required"),
  })
  // .refine(checkFn, options) enforces a cross-field rule after individual fields pass.
  // Here: at least one of `email` or `username` must be provided; `path` attaches the error to `email`.
  .refine((data) => Boolean(data.email || data.username), {
    message: "Email/username and password are required",
    path: ["email"],
  });
