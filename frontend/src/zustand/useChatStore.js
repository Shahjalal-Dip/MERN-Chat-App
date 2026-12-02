import { create } from "zustand";

const getInitialSoundSetting = () => {
	try {
		const raw = localStorage.getItem("chat-sound-enabled");
		return raw === null ? true : raw === "true";
	} catch {
		return true;
	}
};

const mergeDeduplicatedMessages = (existing, incoming, prepend = false) => {
	const combined = prepend ? [...incoming, ...existing] : [...existing, ...incoming];
	const seen = new Set();
	const result = [];
	for (const msg of combined) {
		const key = msg._id || msg.clientMessageId;
		if (key && seen.has(key)) continue;
		if (key) seen.add(key);
		result.push(msg);
	}
	return result;
};

const useChatStore = create((set) => ({
	conversations: [],
	users: [],
	selectedConversationId: null,
	messagesByConversation: {},
	paginationByConversation: {},
	typingByConversation: {},
	soundEnabled: getInitialSoundSetting(),

	setConversations: (conversations) =>
		set({
			conversations: [...conversations].sort(
				(a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0)
			),
		}),

	upsertConversation: (conversation) =>
		set((state) => {
			const idx = state.conversations.findIndex((c) => c._id === conversation._id);
			const next =
				idx >= 0
					? state.conversations.map((c, i) => (i === idx ? { ...c, ...conversation } : c))
					: [conversation, ...state.conversations];
			next.sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0));
			return { conversations: next };
		}),

	removeConversation: (conversationId) =>
		set((state) => {
			const nextMessages = { ...state.messagesByConversation };
			delete nextMessages[conversationId];
			return {
				conversations: state.conversations.filter((c) => c._id !== conversationId),
				selectedConversationId:
					state.selectedConversationId === conversationId ? null : state.selectedConversationId,
				messagesByConversation: nextMessages,
			};
		}),

	setUsers: (users) => set({ users }),

	setSelectedConversationId: (conversationId) =>
		set((state) => ({
			selectedConversationId: conversationId,
			conversations: state.conversations.map((c) =>
				c._id === conversationId ? { ...c, unreadCount: 0 } : c
			),
		})),

	setMessagesForConversation: (conversationId, messages, pagination) =>
		set((state) => ({
			messagesByConversation: {
				...state.messagesByConversation,
				[conversationId]: mergeDeduplicatedMessages([], messages),
			},
			paginationByConversation: {
				...state.paginationByConversation,
				[conversationId]: pagination,
			},
		})),

	prependMessagesForConversation: (conversationId, olderMessages, pagination) =>
		set((state) => {
			const existing = state.messagesByConversation[conversationId] || [];
			return {
				messagesByConversation: {
					...state.messagesByConversation,
					[conversationId]: mergeDeduplicatedMessages(existing, olderMessages, true),
				},
				paginationByConversation: {
					...state.paginationByConversation,
					[conversationId]: pagination,
				},
			};
		}),

	addOrReplaceMessage: (conversationId, message, { incrementUnread = false } = {}) =>
		set((state) => {
			const existing = state.messagesByConversation[conversationId] || [];
			const matchIndex = existing.findIndex(
				(m) =>
					(message._id && m._id === message._id) ||
					(message.clientMessageId && m.clientMessageId === message.clientMessageId)
			);

			const updatedMessages =
				matchIndex >= 0
					? existing.map((m, i) => (i === matchIndex ? message : m))
					: [...existing, message];

			const updatedConversations = state.conversations
				.map((c) => {
					if (c._id !== conversationId) return c;
					return {
						...c,
						lastMessage: message,
						lastMessageAt: message.createdAt || c.lastMessageAt,
						unreadCount: incrementUnread ? (c.unreadCount || 0) + 1 : c.unreadCount || 0,
					};
				})
				.sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0));

			return {
				messagesByConversation: {
					...state.messagesByConversation,
					[conversationId]: updatedMessages,
				},
				conversations: updatedConversations,
			};
		}),

	markMessageFailed: (conversationId, clientMessageId) =>
		set((state) => {
			const existing = state.messagesByConversation[conversationId] || [];
			return {
				messagesByConversation: {
					...state.messagesByConversation,
					[conversationId]: existing.map((m) =>
						m.clientMessageId === clientMessageId ? { ...m, failed: true, optimistic: false } : m
					),
				},
			};
		}),

	removeOptimisticMessage: (conversationId, clientMessageId) =>
		set((state) => {
			const existing = state.messagesByConversation[conversationId] || [];
			return {
				messagesByConversation: {
					...state.messagesByConversation,
					[conversationId]: existing.filter((m) => m.clientMessageId !== clientMessageId),
				},
			};
		}),

	updateMessage: (updatedMessage) =>
		set((state) => {
			const convId = updatedMessage.conversationId;
			const existing = state.messagesByConversation[convId] || [];
			return {
				messagesByConversation: {
					...state.messagesByConversation,
					[convId]: existing.map((m) => (m._id === updatedMessage._id ? updatedMessage : m)),
				},
				conversations: state.conversations.map((c) =>
					c._id === convId && c.lastMessage?._id === updatedMessage._id
						? { ...c, lastMessage: updatedMessage }
						: c
				),
			};
		}),

	markMessageDeleted: ({ conversationId, _id, deletedAt }) =>
		set((state) => {
			const existing = state.messagesByConversation[conversationId] || [];
			const applyDelete = (m) =>
				m._id === _id ? { ...m, message: "", attachments: [], reactions: [], deletedAt } : m;
			return {
				messagesByConversation: {
					...state.messagesByConversation,
					[conversationId]: existing.map(applyDelete),
				},
				conversations: state.conversations.map((c) =>
					c._id === conversationId && c.lastMessage?._id === _id
						? { ...c, lastMessage: applyDelete(c.lastMessage) }
						: c
				),
			};
		}),

	updateMessageReactions: ({ conversationId, messageId, reactions }) =>
		set((state) => {
			const existing = state.messagesByConversation[conversationId] || [];
			return {
				messagesByConversation: {
					...state.messagesByConversation,
					[conversationId]: existing.map((m) =>
						m._id === messageId ? { ...m, reactions } : m
					),
				},
			};
		}),

	markConversationMessagesRead: ({ conversationId, userId, readAt, messageIds }) =>
		set((state) => {
			const existing = state.messagesByConversation[conversationId] || [];
			const idSet = new Set(messageIds || []);
			return {
				messagesByConversation: {
					...state.messagesByConversation,
					[conversationId]: existing.map((m) => {
						if (idSet.size > 0 && !idSet.has(m._id)) return m;
						const alreadyRead = (m.readBy || []).some((r) => r.userId === userId);
						if (alreadyRead) return m;
						return {
							...m,
							readBy: [...(m.readBy || []), { userId, readAt }],
						};
					}),
				},
			};
		}),

	clearUnreadCount: (conversationId) =>
		set((state) => ({
			conversations: state.conversations.map((c) =>
				c._id === conversationId ? { ...c, unreadCount: 0 } : c
			),
		})),

	setTypingUser: (conversationId, userId, fullName) =>
		set((state) => ({
			typingByConversation: {
				...state.typingByConversation,
				[conversationId]: {
					...(state.typingByConversation[conversationId] || {}),
					[userId]: fullName,
				},
			},
		})),

	clearTypingUser: (conversationId, userId) =>
		set((state) => {
			const current = { ...(state.typingByConversation[conversationId] || {}) };
			delete current[userId];
			return {
				typingByConversation: {
					...state.typingByConversation,
					[conversationId]: current,
				},
			};
		}),

	toggleSound: () =>
		set((state) => {
			const next = !state.soundEnabled;
			try {
				localStorage.setItem("chat-sound-enabled", String(next));
			} catch {
				// Ignore storage quota errors
			}
			return { soundEnabled: next };
		}),

	resetChatState: () =>
		set({
			conversations: [],
			users: [],
			selectedConversationId: null,
			messagesByConversation: {},
			paginationByConversation: {},
			typingByConversation: {},
		}),
}));

export default useChatStore;
