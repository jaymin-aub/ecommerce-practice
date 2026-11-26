// Test helpers that create data in the in-memory DB.
// Test files call these from their own beforeEach (or inside a test), because
// setup.ts wipes every collection after each test.
// Every helper takes overrides, so a test changes only the fields it cares about.

import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import Product from "../../models/product.model.ts";
import User from "../../models/user.model.ts";
import type { ProductModelType } from "../../types/product.type.ts";
import type { UserModelType } from "../../types/user.type.ts";

// Any user field can be overridden. rawPassword is test-only: it is the plain
// text we hash, so a login test knows which password to send.
export interface SeedUserOptions extends Partial<UserModelType> {
  readonly rawPassword?: string;
}

// Creates one user in the DB and returns it as a plain object.
export async function seedUser(
  options: SeedUserOptions = {},
): Promise<UserModelType> {
  // Split rawPassword off so it is not spread into the User document below.
  const { rawPassword = "password123", ...overrides } = options;
  // Default id is 1; email and username are derived from it, so different ids
  // never collide on unique fields.
  const id = overrides.id ?? 1;
  // Passwords are stored hashed (bcrypt cost 10, like production). Hashing is
  // slow on purpose, so skip it if the test passes a ready-made hash.
  const hashedPassword =
    overrides.password ?? (await bcrypt.hash(rawPassword, 10));

  const doc = await User.create({
    id,
    firstName: "Test",
    lastName: "User",
    email: `user${id}@example.com`,
    username: `user${id}`,
    password: hashedPassword,
    // Spread last so any override wins over the defaults above.
    ...overrides,
  });

  // toObject() turns the Mongoose document into a plain object.
  return doc.toObject();
}

// Builds a valid JWT without calling the login endpoint, so tests of protected
// routes can send it as `Authorization: Bearer <token>`.
export function signTestToken(
  payload: Partial<{
    readonly id: number;
    readonly email: string;
    readonly username: string;
  }> = {},
): string {
  // Same secret the app uses (globalSetup.ts sets it for tests).
  const secretKey = process.env.JWT_SECRET ?? "test-jwt-secret";
  const id = payload.id ?? 1;

  // Defaults match seedUser's, so a token for id N belongs to the user seeded
  // with id N.
  return jwt.sign(
    {
      id,
      email: payload.email ?? `user${id}@example.com`,
      username: payload.username ?? `user${id}`,
    },
    secretKey,
    { expiresIn: "1h" },
  );
}

// Creates one product with sensible defaults. Override stock, price and so on
// to set up a specific scenario (for example stock: 1 for a race condition).
export async function seedProduct(
  overrides: Partial<ProductModelType> = {},
): Promise<ProductModelType> {
  const id = overrides.id ?? 1;
  const doc = await Product.create({
    id,
    title: `Test Product ${id}`,
    description: `Description for test product ${id}`,
    price: 50,
    rating: 4.5,
    stock: 10,
    brand: "TestBrand",
    category: "skincare",
    thumbnail: `https://example.com/product-${id}.jpg`,
    images: [`https://example.com/product-${id}.jpg`],
    taxPercentage: 12,
    // Spread last so any override wins over the defaults above.
    ...overrides,
  });

  return doc.toObject();
}

// Creates `count` products (ids 1..count) in a single insert. Useful for
// pagination and list tests. Price is 10 * id, so every product has a
// different, predictable price.
export async function seedProducts(count: number): Promise<ProductModelType[]> {
  const items: ProductModelType[] = Array.from({ length: count }, (_, idx) => {
    const id = idx + 1;
    return {
      id,
      title: `Test Product ${id}`,
      description: `Description for test product ${id}`,
      price: 10 * id,
      rating: 4.5,
      stock: 10,
      brand: "TestBrand",
      category: "skincare",
      thumbnail: `https://example.com/product-${id}.jpg`,
      images: [`https://example.com/product-${id}.jpg`],
      taxPercentage: 12,
    };
  });

  // One insertMany call is faster than looping over Product.create.
  const docs = await Product.insertMany(items);
  return docs.map((doc) => doc.toObject());
}
