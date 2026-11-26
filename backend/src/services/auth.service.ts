import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import type { HydratedDocument } from "mongoose";
import type {
  AuthResponseDto,
  LoginDto,
  SignupDto,
  UserResponseDto,
} from "@shared";
import User from "../models/user.model.ts";
import type { UserModelType } from "../types/user.type.ts";
import { BadRequestError, NotFoundError, UnauthorizedError } from "../utils/errors.ts";

export class AuthService {
  private readonly saltRounds = 10;
  private readonly tokenExpiration = "2h";

  private generateToken(payload: {
    readonly id: number;
    readonly email: string;
    readonly username: string;
  }): string {
    const secretKey = process.env.JWT_SECRET;
    if (!secretKey) {
      throw new Error("JWT_SECRET environment variable is not configured");
    }

    return jwt.sign(payload, secretKey, { expiresIn: this.tokenExpiration });
  }

  private sanitizeUser(
    userDoc: HydratedDocument<UserModelType>,
  ): UserResponseDto {
    const userData = userDoc.toObject();
    delete (userData as { password?: string }).password;
    return userData as unknown as UserResponseDto;
  }

  async signUp(dto: SignupDto): Promise<AuthResponseDto> {
    const email = dto.email.trim().toLowerCase();
    const username = dto.username?.trim();

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email }, ...(username ? [{ username }] : [])],
    }).lean<UserModelType>();

    if (existingUser) {
      const isEmailTaken = existingUser.email === email;
      throw new BadRequestError(
        isEmailTaken ? "Email already in use" : "Username already in use",
      );
    }

    // Hash password asynchronously
    const hashedPassword = await bcrypt.hash(dto.password, this.saltRounds);

    // Server always generates numeric ID (never trust client-supplied id)
    const lastUser = await User.findOne()
      .sort({ id: -1 })
      .select("id")
      .lean<{ id: number }>();
    const userId = lastUser?.id ? lastUser.id + 1 : 1;

    const token = this.generateToken({
      id: userId,
      email,
      username: username ?? "",
    });

    const newUser = new User({
      id: userId,
      email,
      password: hashedPassword,
      username,
      firstName: dto.firstName,
      lastName: dto.lastName,
      age: dto.age,
      gender: dto.gender,
      address: dto.address,
      company: dto.company,
      isDeleted: false,
      token,
    });

    const savedUser = await newUser.save();

    return {
      token,
      user: this.sanitizeUser(savedUser),
    };
  }

  async login(credentials: LoginDto): Promise<AuthResponseDto> {
    const identifier = credentials.email || credentials.username;
    if (!identifier) {
      throw new BadRequestError("Email or username is required");
    }

    const trimmedIdentifier = identifier.trim();

    const user = await User.findOne({
      $or: [
        { email: trimmedIdentifier.toLowerCase() },
        { username: trimmedIdentifier },
      ],
      isDeleted: false,
    });

    if (!user) {
      throw new UnauthorizedError("Invalid credentials");
    }

    const isMatch = await bcrypt.compare(credentials.password, user.password);
    if (!isMatch) {
      throw new UnauthorizedError("Invalid credentials");
    }

    const token = this.generateToken({
      id: user.id,
      email: user.email,
      username: user.username,
    });

    user.token = token;
    await user.save();

    return {
      token,
      user: this.sanitizeUser(user),
    };
  }

  async getMe(userId: number): Promise<UserResponseDto> {
    const user = await User.findOne({
      id: userId,
      isDeleted: false,
    }).lean<UserModelType>();

    if (!user) {
      throw new NotFoundError("User not found");
    }

    const { password: _password, ...sanitized } = user;
    return sanitized as unknown as UserResponseDto;
  }
}

export const authService = new AuthService();
