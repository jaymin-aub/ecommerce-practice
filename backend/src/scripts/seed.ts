import mongoose from "mongoose";
import { readFile } from "fs/promises";
import bcrypt from "bcrypt";
import Product from "../models/product.model.ts";
import User from "../models/user.model.ts";
import connectDB from "../config/database.ts";

process.loadEnvFile();

const seedDatabase = async () => {
  try {
    await connectDB();

    const rawData = await readFile("src/data/data.json", "utf-8");
    const { products, users } = JSON.parse(rawData);

    console.log("Clearing existing data...");
    await Product.deleteMany({});
    await User.deleteMany({});

    console.log(`Inserting ${products.length} products...`);
    const preparedProducts = products.map((product: Record<string, unknown>) => ({
      ...product,
      taxPercentage: typeof product.taxPercentage === "number" ? product.taxPercentage : 10,
    }));
    await Product.insertMany(preparedProducts);

    console.log(`Hashing passwords and inserting ${users.length} users...`);
    const saltRounds = 10;
    const preparedUsers = await Promise.all(
      users.map(async (user: Record<string, unknown>) => {
        const plainPassword = typeof user.password === "string" ? user.password : "password123";
        const hashedPassword = await bcrypt.hash(plainPassword, saltRounds);
        return {
          ...user,
          password: hashedPassword,
          token: typeof user.token === "string" ? user.token : "",
        };
      }),
    );
    await User.insertMany(preparedUsers);

    console.log("Database seeded successfully! 🎉");
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error("Error seeding database:", error);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seedDatabase();
