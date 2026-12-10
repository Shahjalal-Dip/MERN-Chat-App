import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { buildOriginMatchers, isOriginAllowed } from "../backend/config/env.js";
import { startTestServer, stopTestServer } from "./helpers/testServer.js";

describe("Deployment CORS, Origin Wildcards & Root Service Endpoint", () => {
	let ctx;

	beforeAll(async () => {
		ctx = await startTestServer();
	});

	afterAll(async () => {
		await stopTestServer(ctx);
	});

	it("matches exact and wildcard Vercel preview origins safely", () => {
		const matchers = buildOriginMatchers([
			"https://chat-app.vercel.app",
			"https://chat-app-*.vercel.app",
		]);

		expect(isOriginAllowed("https://chat-app.vercel.app", matchers)).toBe(true);
		expect(isOriginAllowed("https://chat-app.vercel.app/", matchers)).toBe(true);
		expect(isOriginAllowed("https://chat-app-git-main-user.vercel.app", matchers)).toBe(true);

		expect(isOriginAllowed("https://evil-chat-app.vercel.app", matchers)).toBe(false);
		expect(isOriginAllowed("https://chat-app-1.vercel.app.attacker.com", matchers)).toBe(false);
	});

	it("returns API metadata on GET / when frontend static serving is disabled", async () => {
		const res = await request(ctx.server).get("/");
		expect(res.status).toBe(200);
		expect(res.body).toEqual({
			service: "mern-chat-app-api",
			status: "ok",
			health: "/api/health",
		});
	});

	it("returns CORS credentials headers for allowed origins and blocks disallowed origins", async () => {
		const allowed = await request(ctx.server)
			.get("/api/health")
			.set("Origin", "http://localhost:3000");

		expect(allowed.status).toBe(200);
		expect(allowed.headers["access-control-allow-origin"]).toBe("http://localhost:3000");
		expect(allowed.headers["access-control-allow-credentials"]).toBe("true");

		const blocked = await request(ctx.server)
			.get("/api/health")
			.set("Origin", "https://unauthorized-origin.example.com");

		expect(blocked.status).toBe(403);
		expect(blocked.headers["access-control-allow-origin"]).toBeUndefined();
	});
});
