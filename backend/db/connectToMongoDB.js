import mongoose from "mongoose";
import { env } from "../config/env.js";
import logger from "../config/logger.js";

export const connectToMongoDB = async (uri = env.MONGO_DB_URI) => {
	if (!uri) {
		throw new Error("MongoDB connection URI is missing");
	}
	mongoose.set("sanitizeFilter", true);
	await mongoose.connect(uri);
	logger.info("Connected to MongoDB");
};

export const disconnectFromMongoDB = async () => {
	if (mongoose.connection.readyState !== 0) {
		await mongoose.disconnect();
		logger.info("Disconnected from MongoDB");
	}
};

export default connectToMongoDB;
