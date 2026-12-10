import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { z } from "zod";
import { AppError } from "../utils/AppError.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isTest = process.env.NODE_ENV === "test";

if (!isTest) {
	dotenv.config({ path: path.resolve(__dirname, "..", ".env") });
}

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
	COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).optional(),
	SERVE_FRONTEND: z.enum(["true", "false"]).optional().default("false"),
	MAX_FILE_SIZE_MB: z.coerce.number().positive().max(25).default(5),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
	console.error("Invalid environment configuration:", parsed.error.flatten().fieldErrors);
	process.exit(1);
}

const rawEnv = parsed.data;

export const clientOrigins = rawEnv.CLIENT_URL.split(",")
	.map((origin) => origin.trim().replace(/\/+$/, ""))
	.filter(Boolean);

const compileOriginMatcher = (pattern) => {
	if (!pattern.includes("*")) {
		return (origin) => origin === pattern;
	}
	const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]+");
	const regex = new RegExp(`^${escaped}$`);
	return (origin) => regex.test(origin);
};

const originMatchers = clientOrigins.map(compileOriginMatcher);

export const isOriginAllowed = (origin, matchers = originMatchers) => {
	if (!origin) return true;
	const normalized = origin.replace(/\/+$/, "");
	return matchers.some((matches) => matches(normalized));
};

export const buildOriginMatchers = (origins = []) => origins.map(compileOriginMatcher);

export const corsOriginHandler = (origin, callback) => {
	if (isOriginAllowed(origin)) {
		return callback(null, true);
	}
	return callback(new AppError("CORS policy: origin not allowed", 403));
};

const isProd = rawEnv.NODE_ENV === "production";

export const env = {
	...rawEnv,
	clientOrigins,
	cookieSameSite: rawEnv.COOKIE_SAME_SITE || (isProd ? "none" : "lax"),
	serveFrontend: rawEnv.SERVE_FRONTEND === "true",
	maxFileSizeBytes: rawEnv.MAX_FILE_SIZE_MB * 1024 * 1024,
	isProd,
	isDev: rawEnv.NODE_ENV === "development",
	isTest: rawEnv.NODE_ENV === "test",
};
