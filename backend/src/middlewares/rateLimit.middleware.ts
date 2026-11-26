import rateLimit, { MemoryStore } from "express-rate-limit";

export const authRateLimitStore = new MemoryStore();

export const resetAuthRateLimit = (): void => {
  authRateLimitStore.resetAll();
};

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  store: authRateLimitStore,
  message: {
    success: false,
    message: "Too many authentication attempts, please try again later.",
  },
});
