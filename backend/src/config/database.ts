import mongoose from "mongoose";
import { validateEnv } from "./env.ts";

const connectDB = async (): Promise<void> => {
  try {
    const env = validateEnv();
    await mongoose.connect(env.mongoUri);
    console.log("MongoDB connected");
  } catch (error) {
    console.error("MongoDB connection failed:", error);
    process.exit(1);
  }
};

export default connectDB;
