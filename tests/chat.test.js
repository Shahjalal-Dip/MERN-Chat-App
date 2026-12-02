import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import {
	clearTestDatabase,
	signupTestUser,
	startTestServer,
	stopTestServer,
} from "./helpers/testServer.js";

describe("Conversations, Messages, Groups, Search, Reactions & Uploads API", () => {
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

	it("creates an idempotent 1:1 DM, blocks self-DM and invalid IDs", async () => {
		const alice = await signupTestUser(ctx.server, { username: "alice" });
		const bob = await signupTestUser(ctx.server, { username: "bob" });

		const selfRes = await alice.agent
			.post("/api/conversations/dm")
			.send({ recipientId: alice.user._id });
		expect(selfRes.status).toBe(400);

		const invalidRes = await alice.agent
			.post("/api/conversations/dm")
			.send({ recipientId: "not-an-object-id" });
		expect(invalidRes.status).toBe(400);

		const firstDM = await alice.agent
			.post("/api/conversations/dm")
			.send({ recipientId: bob.user._id });
		expect(firstDM.status).toBe(201);

		const secondDM = await bob.agent
			.post("/api/conversations/dm")
			.send({ recipientId: alice.user._id });
		expect(secondDM.status).toBe(200);
		expect(secondDM.body._id).toBe(firstDM.body._id);
	});

	it("supports cursor pagination, search, edit, delete, reactions, and read receipts", async () => {
		const alice = await signupTestUser(ctx.server, { username: "alice" });
		const bob = await signupTestUser(ctx.server, { username: "bob" });
		const charlie = await signupTestUser(ctx.server, { username: "charlie" });

		const dmRes = await alice.agent
			.post("/api/conversations/dm")
			.send({ recipientId: bob.user._id });
		const convId = dmRes.body._id;

		// Send 3 messages + test clientMessageId idempotency
		const m1 = await alice.agent.post(`/api/messages/${convId}`).send({
			message: "First alpha message",
			clientMessageId: "client-1",
		});
		expect(m1.status).toBe(201);

		const m1Dup = await alice.agent.post(`/api/messages/${convId}`).send({
			message: "First alpha message",
			clientMessageId: "client-1",
		});
		expect(m1Dup.status).toBe(200);
		expect(m1Dup.body._id).toBe(m1.body._id);

		const m2 = await alice.agent.post(`/api/messages/${convId}`).send({
			message: "Second beta message",
		});
		const m3 = await bob.agent.post(`/api/messages/${convId}`).send({
			message: "Third gamma message",
		});
		expect(m2.status).toBe(201);
		expect(m3.status).toBe(201);

		// Non-participant cannot read or send messages
		const forbiddenRead = await charlie.agent.get(`/api/messages/${convId}`);
		expect(forbiddenRead.status).toBe(404);

		// Cursor pagination (limit=2)
		const page1 = await bob.agent.get(`/api/messages/${convId}?limit=2`);
		expect(page1.status).toBe(200);
		expect(page1.body.messages).toHaveLength(2);
		expect(page1.body.hasMore).toBe(true);
		expect(page1.body.messages.map((m) => m.message)).toEqual([
			"Second beta message",
			"Third gamma message",
		]);

		const page2 = await bob.agent.get(
			`/api/messages/${convId}?limit=2&before=${page1.body.nextCursor}`
		);
		expect(page2.status, JSON.stringify(page2.body)).toBe(200);
		expect(page2.body.messages).toHaveLength(1);
		expect(page2.body.hasMore).toBe(false);
		expect(page2.body.messages[0].message).toBe("First alpha message");

		// Search messages
		const searchRes = await alice.agent.get(
			`/api/messages/search?conversationId=${convId}&q=beta`
		);
		expect(searchRes.status).toBe(200);
		expect(searchRes.body).toHaveLength(1);
		expect(searchRes.body[0]._id).toBe(m2.body._id);

		const globalSearchRes = await alice.agent.get(`/api/messages/search?q=gamma`);
		expect(globalSearchRes.status).toBe(200);
		expect(globalSearchRes.body).toHaveLength(1);
		expect(globalSearchRes.body[0]._id).toBe(m3.body._id);

		const usersRes = await alice.agent.get(`/api/users?search=bob`);
		expect(usersRes.status).toBe(200);
		expect(usersRes.body).toHaveLength(1);
		expect(usersRes.body[0].username).toBe("bob");

		// Reactions toggle
		const reactOn = await bob.agent
			.post(`/api/messages/${m2.body._id}/reactions`)
			.send({ emoji: "👍" });
		expect(reactOn.status).toBe(200);
		expect(reactOn.body.reactions).toHaveLength(1);

		const reactOff = await bob.agent
			.post(`/api/messages/${m2.body._id}/reactions`)
			.send({ emoji: "👍" });
		expect(reactOff.status).toBe(200);
		expect(reactOff.body.reactions).toHaveLength(0);

		// Edit message authorization & update
		const forbiddenEdit = await bob.agent
			.patch(`/api/messages/${m2.body._id}`)
			.send({ message: "Hacked" });
		expect(forbiddenEdit.status).toBe(403);

		const editRes = await alice.agent
			.patch(`/api/messages/${m2.body._id}`)
			.send({ message: "Second beta edited" });
		expect(editRes.status).toBe(200);
		expect(editRes.body.message).toBe("Second beta edited");
		expect(editRes.body.editedAt).toBeTruthy();

		// Soft-delete message & ensure excluded from search
		const delRes = await alice.agent.delete(`/api/messages/${m2.body._id}`);
		expect(delRes.status).toBe(200);
		expect(delRes.body.deletedAt).toBeTruthy();

		const searchAfterDelete = await alice.agent.get(
			`/api/messages/search?conversationId=${convId}&q=beta`
		);
		expect(searchAfterDelete.status).toBe(200);
		expect(searchAfterDelete.body).toHaveLength(0);

		// Unread count and mark as read
		const bobConvsBefore = await bob.agent.get("/api/conversations");
		expect(bobConvsBefore.body[0].unreadCount).toBe(2);

		const readRes = await bob.agent.post(`/api/conversations/${convId}/read`);
		expect(readRes.status).toBe(200);
		expect(readRes.body.messageIds.length).toBeGreaterThanOrEqual(1);

		const bobConvsAfter = await bob.agent.get("/api/conversations");
		expect(bobConvsAfter.body[0].unreadCount).toBe(0);
	});

	it("manages group chats (create, admin-only update, leave)", async () => {
		const alice = await signupTestUser(ctx.server, { username: "alice" });
		const bob = await signupTestUser(ctx.server, { username: "bob" });
		const charlie = await signupTestUser(ctx.server, { username: "charlie" });

		const groupRes = await alice.agent.post("/api/conversations/group").send({
			groupName: "Core Team",
			participantIds: [bob.user._id],
		});
		expect(groupRes.status).toBe(201);
		expect(groupRes.body.isGroup).toBe(true);
		expect(groupRes.body.participants).toHaveLength(2);

		const groupId = groupRes.body._id;

		// Non-admin Bob cannot rename or add members
		const bobRename = await bob.agent
			.patch(`/api/conversations/${groupId}/group`)
			.send({ groupName: "Renamed by Bob" });
		expect(bobRename.status).toBe(403);

		// Admin Alice adds Charlie and renames
		const aliceUpdate = await alice.agent
			.patch(`/api/conversations/${groupId}/group`)
			.send({ groupName: "Engineering", addParticipantIds: [charlie.user._id] });
		expect(aliceUpdate.status).toBe(200);
		expect(aliceUpdate.body.groupName).toBe("Engineering");
		expect(aliceUpdate.body.participants).toHaveLength(3);

		// Charlie leaves group
		const leaveRes = await charlie.agent.post(`/api/conversations/${groupId}/leave`);
		expect(leaveRes.status).toBe(200);

		const charlieConvs = await charlie.agent.get("/api/conversations");
		expect(charlieConvs.body).toHaveLength(0);
	});

	it("validates file attachments and serves allowed uploads", async () => {
		const alice = await signupTestUser(ctx.server, { username: "alice" });
		const bob = await signupTestUser(ctx.server, { username: "bob" });
		const dmRes = await alice.agent
			.post("/api/conversations/dm")
			.send({ recipientId: bob.user._id });
		const convId = dmRes.body._id;

		// Reject disallowed MIME type
		const badUpload = await alice.agent
			.post(`/api/messages/${convId}`)
			.attach("attachments", Buffer.from("MZ-binary"), {
				filename: "malware.exe",
				contentType: "application/x-msdownload",
			});
		expect(badUpload.status).toBe(400);

		// Accept valid text/plain upload and serve it statically
		const goodUpload = await alice.agent
			.post(`/api/messages/${convId}`)
			.field("message", "See attached notes")
			.attach("attachments", Buffer.from("Hello attachment"), {
				filename: "notes.txt",
				contentType: "text/plain",
			});
		expect(goodUpload.status).toBe(201);
		expect(goodUpload.body.attachments).toHaveLength(1);
		expect(goodUpload.body.attachments[0].kind).toBe("file");

		const downloadRes = await request(ctx.server).get(goodUpload.body.attachments[0].url);
		expect(downloadRes.status).toBe(200);
		expect(downloadRes.text).toBe("Hello attachment");
	});
});
