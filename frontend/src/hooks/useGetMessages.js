import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { apiRequest } from "../lib/api";
import useChatStore from "../zustand/useChatStore";

const EMPTY_MESSAGES = [];
const DEFAULT_PAGINATION = { hasMore: false, nextCursor: null };

const useGetMessages = () => {
	const [loading, setLoading] = useState(false);
	const [loadingMore, setLoadingMore] = useState(false);

	const selectedConversationId = useChatStore((state) => state.selectedConversationId);
	const messages = useChatStore(
		(state) => state.messagesByConversation[selectedConversationId] || EMPTY_MESSAGES
	);
	const pagination = useChatStore(
		(state) => state.paginationByConversation[selectedConversationId] || DEFAULT_PAGINATION
	);
	const setMessagesForConversation = useChatStore((state) => state.setMessagesForConversation);
	const prependMessagesForConversation = useChatStore(
		(state) => state.prependMessagesForConversation
	);
	const clearUnreadCount = useChatStore((state) => state.clearUnreadCount);

	useEffect(() => {
		if (!selectedConversationId) return undefined;

		const controller = new AbortController();

		const fetchInitialMessages = async () => {
			setLoading(true);
			try {
				const data = await apiRequest(`/api/messages/${selectedConversationId}?limit=30`, {
					signal: controller.signal,
				});
				setMessagesForConversation(selectedConversationId, data.messages, {
					hasMore: data.hasMore,
					nextCursor: data.nextCursor,
				});
				clearUnreadCount(selectedConversationId);
				apiRequest(`/api/conversations/${selectedConversationId}/read`, {
					method: "POST",
					signal: controller.signal,
				}).catch(() => {});
			} catch (error) {
				if (error.name !== "AbortError") {
					toast.error(error.message);
				}
			} finally {
				if (!controller.signal.aborted) {
					setLoading(false);
				}
			}
		};

		fetchInitialMessages();
		return () => controller.abort();
	}, [selectedConversationId, setMessagesForConversation, clearUnreadCount]);

	const loadOlderMessages = useCallback(async () => {
		if (!selectedConversationId || !pagination.hasMore || !pagination.nextCursor || loadingMore) {
			return;
		}
		setLoadingMore(true);
		try {
			const data = await apiRequest(
				`/api/messages/${selectedConversationId}?limit=30&before=${pagination.nextCursor}`
			);
			prependMessagesForConversation(selectedConversationId, data.messages, {
				hasMore: data.hasMore,
				nextCursor: data.nextCursor,
			});
		} catch (error) {
			toast.error(error.message);
		} finally {
			setLoadingMore(false);
		}
	}, [
		selectedConversationId,
		pagination.hasMore,
		pagination.nextCursor,
		loadingMore,
		prependMessagesForConversation,
	]);

	return {
		messages,
		loading,
		loadingMore,
		hasMore: pagination.hasMore,
		loadOlderMessages,
	};
};

export default useGetMessages;
