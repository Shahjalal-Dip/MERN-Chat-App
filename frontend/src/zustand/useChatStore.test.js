import { beforeEach, describe, expect, it } from "vitest";
import useChatStore from "./useChatStore";

describe("useChatStore", () => {
	beforeEach(() => {
		useChatStore.getState().resetChatState();
	});

	it("replaces optimistic message by clientMessageId and deduplicates by _id", () => {
		const store = useChatStore.getState();
		store.setConversations([
			{ _id: "conv-1", lastMessageAt: "2025-01-01T00:00:00Z", unreadCount: 0 },
		]);

		store.addOrReplaceMessage("conv-1", {
			_id: "tmp-1",
			clientMessageId: "c-1",
			conversationId: "conv-1",
			message: "Hello",
			optimistic: true,
			createdAt: "2025-01-01T00:01:00Z",
		});

		expect(useChatStore.getState().messagesByConversation["conv-1"]).toHaveLength(1);

		store.addOrReplaceMessage("conv-1", {
			_id: "server-1",
			clientMessageId: "c-1",
			conversationId: "conv-1",
			message: "Hello",
			optimistic: false,
			createdAt: "2025-01-01T00:01:00Z",
		});

		const msgs = useChatStore.getState().messagesByConversation["conv-1"];
		expect(msgs).toHaveLength(1);
		expect(msgs[0]._id).toBe("server-1");
		expect(msgs[0].optimistic).toBe(false);

		// Duplicate socket arrival with same _id does not duplicate
		store.addOrReplaceMessage("conv-1", {
			_id: "server-1",
			conversationId: "conv-1",
			message: "Hello",
		});
		expect(useChatStore.getState().messagesByConversation["conv-1"]).toHaveLength(1);
	});

	it("updates unread counts, reactions, edits, and soft-deletions", () => {
		const store = useChatStore.getState();
		store.setConversations([
			{ _id: "conv-1", lastMessageAt: "2025-01-01T00:00:00Z", unreadCount: 0 },
		]);

		store.addOrReplaceMessage(
			"conv-1",
			{
				_id: "msg-1",
				conversationId: "conv-1",
				message: "Original",
				reactions: [],
				createdAt: "2025-01-01T00:02:00Z",
			},
			{ incrementUnread: true }
		);

		expect(useChatStore.getState().conversations[0].unreadCount).toBe(1);

		store.updateMessageReactions({
			conversationId: "conv-1",
			messageId: "msg-1",
			reactions: [{ emoji: "👍", userId: "u-1" }],
		});
		expect(useChatStore.getState().messagesByConversation["conv-1"][0].reactions).toHaveLength(1);

		store.markMessageDeleted({
			conversationId: "conv-1",
			_id: "msg-1",
			deletedAt: "2025-01-01T00:03:00Z",
		});

		const deletedMsg = useChatStore.getState().messagesByConversation["conv-1"][0];
		expect(deletedMsg.deletedAt).toBe("2025-01-01T00:03:00Z");
		expect(deletedMsg.message).toBe("");
		expect(deletedMsg.reactions).toHaveLength(0);
	});
});
