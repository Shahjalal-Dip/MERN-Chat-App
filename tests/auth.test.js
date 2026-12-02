import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import {
	clearTestDatabase,
	signupTestUser,
	startTestServer,
	stopTestServer,
} from "./helpers/testServer.js";

describe("Authentication & Health API", () => {
	let ctx;

	beforeAll(async () => {
		ctx = await startTestServer();
	});

	beforeEach(async () => {
		await clearTestDatabase();
	});

	afterAll(async () => {
		await stopTestServer(ctx);
	});

	it("returns 200 ok on /api/health when DB is connected", async () => {
		const res = await request(ctx.server).get("/api/health");
		expect(res.status).toBe(200);
		expect(res.body.status).toBe("ok");
		expect(res.body.db).toBe("connected");
	});

	it("signs up a user, normalizes username lowercase, sets httpOnly cookie, and omits password", async () => {
		const { res } = await signupTestUser(ctx.server, {
			fullName: "Alice Smith",
			username: "Alice_Smith",
		});

		expect(res.status).toBe(201);
		expect(res.body.username).toBe("alice_smith");
		expect(res.body.password).toBeUndefined();
		expect(res.headers["set-cookie"]?.[0]).toContain("jwt=");
		expect(res.headers["set-cookie"]?.[0]).toContain("HttpOnly");
	});

	it("rejects duplicate usernames case-insensitively with 409", async () => {
		await signupTestUser(ctx.server, { username: "BobUser" });
		const { res } = await signupTestUser(ctx.server, { username: "bobuser" });

		expect(res.status).toBe(409);
		expect(res.body.error).toMatch(/already exists/i);
	});

	it("validates signup payload and returns 400 on bad input", async () => {
		const res = await request(ctx.server).post("/api/auth/signup").send({
			fullName: "A",
			username: "bad user!",
			password: "123",
			confirmPassword: "456",
			gender: "female",
		});

		expect(res.status).toBe(400);
		expect(res.body.error).toBe("Validation failed");
	});

	it("logs in, validates session via /api/auth/me, and clears session on logout", async () => {
		const { payload } = await signupTestUser(ctx.server, { username: "charlie" });

		const agent = request.agent(ctx.server);
		const badLogin = await agent.post("/api/auth/login").send({
			username: "charlie",
			password: "wrongpassword",
		});
		expect(badLogin.status).toBe(400);

		const loginRes = await agent.post("/api/auth/login").send({
			username: "CHARLIE",
			password: payload.password,
		});
		expect(loginRes.status).toBe(200);
		expect(loginRes.body.username).toBe("charlie");

		const meRes = await agent.get("/api/auth/me");
		expect(meRes.status).toBe(200);
		expect(meRes.body.username).toBe("charlie");

		const logoutRes = await agent.post("/api/auth/logout");
		expect(logoutRes.status).toBe(200);

		const meAfterLogout = await agent.get("/api/auth/me");
		expect(meAfterLogout.status).toBe(401);
	});

	it("returns 401 on invalid JWT cookie instead of 500", async () => {
		const res = await request(ctx.server)
			.get("/api/auth/me")
			.set("Cookie", "jwt=not-a-valid-token");

		expect(res.status).toBe(401);
	});
});
