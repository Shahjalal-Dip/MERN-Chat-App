import { useEffect, useRef } from "react";
import { useSocketContext } from "./useSocketContext";
import { useAuthContext } from "./useAuthContext";
import useChatStore from "../zustand/useChatStore";
import { apiRequest } from "../lib/api";
import notificationSound from "../assets/sounds/notification.mp3";

const useSocketEvents = () => {
	const { socket } = useSocketContext();
	const { authUser } = useAuthContext();
	const typingTimersRef = useRef(new Map());

	useEffect(() => {
		if (!socket || !authUser) return undefined;
		const typingTimers = typingTimersRef.current;

		const handleNewMessage = (newMessage) => {
			const state = useChatStore.getState();
			const senderId =
				typeof newMessage.senderId === "object" ? newMessage.senderId._id : newMessage.senderId;
			const isFromMe = senderId === authUser._id;
			const isCurrentChat = state.selectedConversationId === newMessage.conversationId;

			state.addOrReplaceMessage(newMessage.conversationId, newMessage, {
				incrementUnread: !isFromMe && !isCurrentChat,
			});

			if (!isFromMe) {
				state.clearTypingUser(newMessage.conversationId, senderId);

				if (isCurrentChat) {
					apiRequest(`/api/conversations/${newMessage.conversationId}/read`, {
						method: "POST",
					}).catch(() => {});
				} else if (state.soundEnabled) {
					const sound = new Audio(notificationSound);
					sound.play().catch(() => {});
				}
			}
		};

		const handleConversationCreated = (conversation) => {
			useChatStore.getState().upsertConversation(conversation);
			socket.emit("joinConversation", conversation._id);
		};

		const handleConversationUpdated = (conversation) => {
			useChatStore.getState().upsertConversation(conversation);
		};

		const handleConversationRemoved = ({ conversationId }) => {
			useChatStore.getState().removeConversation(conversationId);
		};

		const handleMessageUpdated = (updatedMessage) => {
			useChatStore.getState().updateMessage(updatedMessage);
		};

		const handleMessageDeleted = (payload) => {
			useChatStore.getState().markMessageDeleted(payload);
		};

		const handleMessageReaction = (payload) => {
			useChatStore.getState().updateMessageReactions(payload);
		};

		const handleMessagesRead = (payload) => {
			useChatStore.getState().markConversationMessagesRead(payload);
		};

		const handleTyping = ({ conversationId, userId, fullName }) => {
			if (userId === authUser._id) return;
			const key = `${conversationId}:${userId}`;
			if (typingTimers.has(key)) {
				clearTimeout(typingTimers.get(key));
			}
			useChatStore.getState().setTypingUser(conversationId, userId, fullName);
			const timeoutId = setTimeout(() => {
				useChatStore.getState().clearTypingUser(conversationId, userId);
				typingTimers.delete(key);
			}, 4000);
			typingTimers.set(key, timeoutId);
		};

		const handleStopTyping = ({ conversationId, userId }) => {
			const key = `${conversationId}:${userId}`;
			if (typingTimers.has(key)) {
				clearTimeout(typingTimers.get(key));
				typingTimers.delete(key);
			}
			useChatStore.getState().clearTypingUser(conversationId, userId);
		};

		const handleReconnect = async () => {
			try {
				const convs = await apiRequest("/api/conversations");
				useChatStore.getState().setConversations(convs);
				const activeId = useChatStore.getState().selectedConversationId;
				if (activeId) {
					const page = await apiRequest(`/api/messages/${activeId}?limit=30`);
					useChatStore.getState().setMessagesForConversation(activeId, page.messages, {
						hasMore: page.hasMore,
						nextCursor: page.nextCursor,
					});
				}
			} catch {
				// Reconnect refresh is best-effort
			}
		};

		socket.on("newMessage", handleNewMessage);
		socket.on("conversationCreated", handleConversationCreated);
		socket.on("conversationUpdated", handleConversationUpdated);
		socket.on("conversationRemoved", handleConversationRemoved);
		socket.on("messageUpdated", handleMessageUpdated);
		socket.on("messageDeleted", handleMessageDeleted);
		socket.on("messageReaction", handleMessageReaction);
		socket.on("messagesRead", handleMessagesRead);
		socket.on("typing", handleTyping);
		socket.on("stopTyping", handleStopTyping);
		socket.io.on("reconnect", handleReconnect);

		return () => {
			socket.off("newMessage", handleNewMessage);
			socket.off("conversationCreated", handleConversationCreated);
			socket.off("conversationUpdated", handleConversationUpdated);
			socket.off("conversationRemoved", handleConversationRemoved);
			socket.off("messageUpdated", handleMessageUpdated);
			socket.off("messageDeleted", handleMessageDeleted);
			socket.off("messageReaction", handleMessageReaction);
			socket.off("messagesRead", handleMessagesRead);
			socket.off("typing", handleTyping);
			socket.off("stopTyping", handleStopTyping);
			socket.io.off("reconnect", handleReconnect);
			for (const timer of typingTimers.values()) {
				clearTimeout(timer);
			}
			typingTimers.clear();
		};
	}, [socket, authUser]);
};

export default useSocketEvents;
