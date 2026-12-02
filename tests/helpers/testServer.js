import fs from "fs";
import path from "path";
import http from "http";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";

process.env.NODE_ENV = "test";

const { createApp } = await import("../../backend/app.js");
const { initSocket, closeSocket } = await import("../../backend/socket/socket.js");
const { connectToMongoDB, disconnectFromMongoDB } = await import(
	"../../backend/db/connectToMongoDB.js"
);
const { UPLOADS_DIR } = await import("../../backend/middleware/upload.js");

export async function startTestServer() {
	const mongoServer = await MongoMemoryServer.create();
	await connectToMongoDB(mongoServer.getUri());

	const app = createApp();
	const server = http.createServer(app);
	initSocket(server);

	await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
	const { port } = server.address();
	const baseUrl = `http://127.0.0.1:${port}`;

	return {
		app,
		server,
		mongoServer,
		baseUrl,
	};
}

export async function clearTestDatabase() {
	const collections = mongoose.connection.collections;
	for (const key of Object.keys(collections)) {
		await collections[key].deleteMany({});
	}
}

export async function cleanupTestUploads() {
	if (!fs.existsSync(UPLOADS_DIR)) return;
	const entries = await fs.promises.readdir(UPLOADS_DIR);
	await Promise.all(
		entries
			.filter((name) => name !== ".gitkeep")
			.map((name) => fs.promises.unlink(path.join(UPLOADS_DIR, name)).catch(() => {}))
	);
}

export async function stopTestServer({ server, mongoServer }) {
	await closeSocket();
	await new Promise((resolve) => server.close(resolve));
	await disconnectFromMongoDB();
	await mongoServer.stop();
	await cleanupTestUploads();
}

export async function signupTestUser(server, overrides = {}) {
	const agent = request.agent(server);
	const payload = {
		fullName: "Alice Tester",
		username: `alice_${Math.random().toString(36).slice(2, 8)}`,
		password: "password123",
		confirmPassword: "password123",
		gender: "female",
		...overrides,
	};

	const res = await agent.post("/api/auth/signup").send(payload);
	return { agent, res, user: res.body, payload };
}
