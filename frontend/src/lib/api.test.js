import { describe, expect, it } from "vitest";
import { resolveApiUrl, resolveAssetUrl } from "./api";

describe("API and Asset URL resolution", () => {
	it("keeps relative paths when baseUrl is empty (local Vite proxy)", () => {
		expect(resolveApiUrl("/api/auth/me", "")).toBe("/api/auth/me");
		expect(resolveAssetUrl("/uploads/pic.png", "")).toBe("/uploads/pic.png");
	});

	it("prefixes relative API and upload paths with VITE_SERVER_URL (Render backend)", () => {
		expect(resolveApiUrl("/api/conversations", "https://chat-api.onrender.com/")).toBe(
			"https://chat-api.onrender.com/api/conversations"
		);
		expect(resolveAssetUrl("/uploads/doc.pdf", "https://chat-api.onrender.com")).toBe(
			"https://chat-api.onrender.com/uploads/doc.pdf"
		);
	});

	it("leaves absolute, blob, and data URLs untouched", () => {
		expect(
			resolveAssetUrl("https://avatar.iran.liara.run/public/boy", "https://chat-api.onrender.com")
		).toBe("https://avatar.iran.liara.run/public/boy");
		expect(resolveAssetUrl("blob:http://localhost:3000/123", "https://chat-api.onrender.com")).toBe(
			"blob:http://localhost:3000/123"
		);
		expect(resolveAssetUrl("data:image/png;base64,abc", "https://chat-api.onrender.com")).toBe(
			"data:image/png;base64,abc"
		);
	});
});
