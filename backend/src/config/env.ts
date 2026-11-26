export interface EnvConfig {
  readonly port: number;
  readonly hostname: string;
  readonly mongoUri: string;
  readonly jwtSecret: string;
  readonly clientOrigins: readonly string[];
}

export function loadEnv(): void {
  try {
    process.loadEnvFile();
  } catch (err: unknown) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code: unknown }).code === "ENOENT"
    ) {
      return;
    }
    throw err;
  }
}

export function validateEnv(
  rawEnv: Record<string, string | undefined> = process.env,
): EnvConfig {
  const mongoUri = rawEnv.MONGO_URI?.trim();
  if (!mongoUri) {
    throw new Error("Missing required environment variable: MONGO_URI");
  }

  const jwtSecret = rawEnv.JWT_SECRET?.trim();
  if (!jwtSecret) {
    throw new Error("Missing required environment variable: JWT_SECRET");
  }

  const port = Number(rawEnv.PORT ?? 3000);
  if (!Number.isInteger(port) || port <= 0) {
    throw new Error(
      "Invalid environment variable: PORT must be a positive integer",
    );
  }

  const hostname = rawEnv.HOSTNAME?.trim() || "localhost";
  const clientOrigins = rawEnv.CLIENT_ORIGIN
    ? rawEnv.CLIENT_ORIGIN.split(",")
        .map((origin) => origin.trim())
        .filter((origin) => origin.length > 0)
    : ["http://localhost:4200", "http://127.0.0.1:4200"];

  return {
    port,
    hostname,
    mongoUri,
    jwtSecret,
    clientOrigins,
  };
}
