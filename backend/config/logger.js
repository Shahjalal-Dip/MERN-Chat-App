import pino from "pino";
import { env } from "./env.js";

const logger = pino({
	level: env.isTest ? "silent" : env.isProd ? "info" : "debug",
	redact: {
		paths: [
			"req.headers.cookie",
			"req.headers.authorization",
			"*.password",
			"*.confirmPassword",
			"*.token",
		],
		censor: "[REDACTED]",
	},
	base: {
		env: env.NODE_ENV,
	},
});

export default logger;
