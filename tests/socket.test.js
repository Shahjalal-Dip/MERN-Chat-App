import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { io as ioClient } from "socket.io-client";
import {
	clearTestDatabase,
	signupTestUser,
	startTestServer,
	stopTestServer,
} from "./helpers/testServer.js";

const extractJwtCookie = (setCookieHeader) => {
	const raw = Array.isArray(setCookieHeader) ? setCookieHeader[0] : setCookieHeader;
	return raw ? raw.split(";")[0] : "";
};

const connectSocket = (baseUrl, cookieHeader) =>
	new Promise((resolve, reject) => {
		const socket = ioClient(baseUrl, {
			transports: ["websocket"],
			extraHeaders: cookieHeader ? { Cookie: cookieHeader } : {},
			reconnection: false,
		});
		socket.on("connect", () => resolve(socket));
		socket.on("connect_error", (err) => {
			socket.close();
			reject(err);
		});
	});

describe("Socket.IO Authentication, Presence & Real-Time Delivery", () => {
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

	it("rejects unauthenticated socket connections", async () => {
		await expect(connectSocket(ctx.baseUrl, "")).rejects.toThrow(/Unauthorized/i);
	});

	it("delivers server-emitted messages, typing indicators, and preserves multi-tab presence", async () => {
		const alice = await signupTestUser(ctx.server, { username: "alice" });
		const bob = await signupTestUser(ctx.server, { username: "bob" });

		const aliceCookie = extractJwtCookie(alice.res.headers["set-cookie"]);
		const bobCookie = extractJwtCookie(bob.res.headers["set-cookie"]);

		const dmRes = await alice.agent
			.post("/api/conversations/dm")
			.send({ recipientId: bob.user._id });
		const convId = dmRes.body._id;

		const aliceSocket1 = await connectSocket(ctx.baseUrl, aliceCookie);
		const aliceSocket2 = await connectSocket(ctx.baseUrl, aliceCookie);
		const bobSocket = await connectSocket(ctx.baseUrl, bobCookie);

		try {
			// Verify real-time message delivery via REST -> Socket
			const incomingPromise = new Promise((resolve) => {
				bobSocket.once("newMessage", resolve);
			});

			await alice.agent.post(`/api/messages/${convId}`).send({
				message: "Hello Bob in real time!",
			});

			const receivedMsg = await incomingPromise;
			expect(receivedMsg.message).toBe("Hello Bob in real time!");
			expect(receivedMsg.conversationId).toBe(convId);

			// Verify typing indicator delivery
			const typingPromise = new Promise((resolve) => {
				bobSocket.once("typing", resolve);
			});
			aliceSocket1.emit("typing", { conversationId: convId });
			const typingEvent = await typingPromise;
			expect(typingEvent.userId).toBe(alice.user._id);
			expect(typingEvent.conversationId).toBe(convId);

			// Multi-tab presence: closing 1 of 2 Alice tabs keeps Alice online
			aliceSocket1.close();
			await new Promise((r) => setTimeout(r, 100));

			const offlineAfterLastTab = new Promise((resolve) => {
				bobSocket.on("getOnlineUsers", (users) => {
					if (!users.includes(alice.user._id)) {
						resolve(users);
					}
				});
			});
			aliceSocket2.close();
			const onlineAfterClose = await offlineAfterLastTab;
			expect(onlineAfterClose).not.toContain(alice.user._id);
			expect(onlineAfterClose).toContain(bob.user._id);
		} finally {
			aliceSocket1.close();
			aliceSocket2.close();
			bobSocket.close();
		}
	});
});
