import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import pinoHttp from "pino-http";
import mongoose from "mongoose";

import { corsOriginHandler, env } from "./config/env.js";
import logger from "./config/logger.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { UPLOADS_DIR } from "./middleware/upload.js";
import authRoutes from "./routes/auth.routes.js";
import conversationRoutes from "./routes/conversation.routes.js";
import messageRoutes from "./routes/message.routes.js";
import userRoutes from "./routes/user.routes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const createApp = () => {
	const app = express();

	if (env.isProd) {
		app.set("trust proxy", 1);
	}

	app.use(
		helmet({
			crossOriginResourcePolicy: { policy: "cross-origin" },
			contentSecurityPolicy: env.isProd
				? {
						directives: {
							defaultSrc: ["'self'"],
							imgSrc: ["'self'", "data:", "blob:", "https:"],
							mediaSrc: ["'self'", "data:", "blob:"],
							connectSrc: [
								"'self'",
								"ws:",
								"wss:",
								...env.clientOrigins.filter((o) => !o.includes("*")),
							],
						},
					}
				: false,
		})
	);

	app.use(
		cors({
			origin: corsOriginHandler,
			credentials: true,
		})
	);

	if (!env.isTest) {
		app.use(
			pinoHttp({
				logger,
				autoLogging: {
					ignore: (req) => req.url === "/api/health",
				},
			})
		);
	}

	app.use(express.json({ limit: "64kb" }));
	app.use(express.urlencoded({ extended: true, limit: "64kb" }));
	app.use(cookieParser());

	const authLimiter = rateLimit({
		windowMs: 15 * 60 * 1000,
		max: 30,
		standardHeaders: true,
		legacyHeaders: false,
		skip: () => env.isTest,
		message: { error: "Too many authentication attempts, please try again later." },
	});

	const apiLimiter = rateLimit({
		windowMs: 60 * 1000,
		max: 180,
		standardHeaders: true,
		legacyHeaders: false,
		skip: () => env.isTest,
		message: { error: "Too many requests, please slow down." },
	});

	app.get("/api/health", (_req, res) => {
		const dbConnected = mongoose.connection.readyState === 1;
		res.status(dbConnected ? 200 : 503).json({
			status: dbConnected ? "ok" : "degraded",
			db: dbConnected ? "connected" : "disconnected",
			uptime: Math.floor(process.uptime()),
		});
	});

	app.use("/api", apiLimiter);
	app.use("/api/auth", authLimiter, authRoutes);
	app.use("/api/conversations", conversationRoutes);
	app.use("/api/messages", messageRoutes);
	app.use("/api/users", userRoutes);

	app.use("/uploads", express.static(UPLOADS_DIR));

	const distPath = path.resolve(__dirname, "..", "frontend", "dist");
	const distIndexPath = path.join(distPath, "index.html");

	if (env.serveFrontend && fs.existsSync(distIndexPath)) {
		app.use(express.static(distPath));
		app.get("*", (req, res, next) => {
			if (req.path.startsWith("/api") || req.path.startsWith("/uploads")) {
				return next();
			}
			return res.sendFile(distIndexPath);
		});
	} else {
		app.get("/", (_req, res) => {
			res.status(200).json({
				service: "mern-chat-app-api",
				status: "ok",
				health: "/api/health",
			});
		});
	}

	app.use("/api/*", notFoundHandler);
	app.use(errorHandler);

	return app;
};
