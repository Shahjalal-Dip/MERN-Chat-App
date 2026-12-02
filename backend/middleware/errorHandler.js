import multer from "multer";
import { ZodError } from "zod";
import logger from "../config/logger.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

export const notFoundHandler = (req, _res, next) => {
	next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

export const errorHandler = (err, req, res, _next) => {
	let statusCode = err.statusCode || 500;
	let message = err.message || "Internal server error";
	let details = err.details;

	if (err instanceof ZodError) {
		statusCode = 400;
		message = "Validation failed";
		details = err.errors.map((issue) => ({
			path: issue.path.join("."),
			message: issue.message,
		}));
	} else if (err.name === "ValidationError") {
		statusCode = 400;
		message = Object.values(err.errors)
			.map((e) => e.message)
			.join(", ");
	} else if (err.name === "CastError") {
		statusCode = 400;
		message = `Invalid ${err.path || "identifier"} format`;
	} else if (err.code === 11000) {
		statusCode = 409;
		const field = Object.keys(err.keyPattern || {})[0] || "field";
		message = `${field} already exists`;
	} else if (err instanceof multer.MulterError) {
		statusCode = 400;
		if (err.code === "LIMIT_FILE_SIZE") {
			message = `File exceeds maximum allowed size (${env.MAX_FILE_SIZE_MB} MB)`;
		} else if (err.code === "LIMIT_FILE_COUNT") {
			message = "Too many files uploaded at once";
		} else {
			message = err.message;
		}
	} else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
		statusCode = 401;
		message = "Unauthorized - Invalid or expired token";
	} else if (!(err instanceof AppError) && statusCode >= 500) {
		logger.error({ err, path: req.originalUrl, method: req.method }, "Unhandled server error");
		if (env.isProd) {
			message = "Internal server error";
		}
	}

	if (statusCode < 500) {
		logger.warn({ statusCode, message, path: req.originalUrl }, "Request error");
	}

	res.status(statusCode).json({
		error: message,
		...(details ? { details } : {}),
	});
};
