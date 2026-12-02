import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const isTest = process.env.NODE_ENV === "test";

const envSchema = z.object({
	NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
	PORT: z.coerce.number().int().positive().default(5000),
	MONGO_DB_URI: isTest
		? z.string().optional().default("")
		: z.string().min(1, "MONGO_DB_URI is required"),
	JWT_SECRET: isTest
		? z.string().min(16).default("test-jwt-secret-key-for-vitest-32chars")
		: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
	CLIENT_URL: z.string().default("http://localhost:3000"),
	MAX_FILE_SIZE_MB: z.coerce.number().positive().max(25).default(5),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
	console.error("Invalid environment configuration:", parsed.error.flatten().fieldErrors);
	process.exit(1);
}

const rawEnv = parsed.data;

export const clientOrigins = rawEnv.CLIENT_URL.split(",")
	.map((origin) => origin.trim())
	.filter(Boolean);

export const env = {
	...rawEnv,
	clientOrigins,
	maxFileSizeBytes: rawEnv.MAX_FILE_SIZE_MB * 1024 * 1024,
	isProd: rawEnv.NODE_ENV === "production",
	isDev: rawEnv.NODE_ENV === "development",
	isTest: rawEnv.NODE_ENV === "test",
};
