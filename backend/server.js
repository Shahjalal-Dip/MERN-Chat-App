import http from "http";
import { env } from "./config/env.js";
import logger from "./config/logger.js";
import { connectToMongoDB, disconnectFromMongoDB } from "./db/connectToMongoDB.js";
import { createApp } from "./app.js";
import { initSocket, closeSocket } from "./socket/socket.js";

const startServer = async () => {
	try {
		await connectToMongoDB();

		const app = createApp();
		const server = http.createServer(app);
		initSocket(server);

		server.listen(env.PORT, () => {
			logger.info({ port: env.PORT, origins: env.clientOrigins }, "Server is running");
		});

		const shutdown = async (signal) => {
			logger.info({ signal }, "Shutting down gracefully...");
			try {
				await closeSocket();
				await new Promise((resolve) => server.close(resolve));
				await disconnectFromMongoDB();
				process.exit(0);
			} catch (err) {
				logger.error({ err }, "Error during graceful shutdown");
				process.exit(1);
			}
		};

		process.on("SIGINT", () => shutdown("SIGINT"));
		process.on("SIGTERM", () => shutdown("SIGTERM"));
	} catch (error) {
		logger.fatal({ error }, "Failed to start server");
		process.exit(1);
	}
};

startServer();
