import { useState } from "react";
import toast from "react-hot-toast";
import { apiRequest } from "../lib/api";
import useChatStore from "../zustand/useChatStore";
import { useSocketContext } from "./useSocketContext";

const useConversationActions = () => {
	const [submitting, setSubmitting] = useState(false);
	const upsertConversation = useChatStore((state) => state.upsertConversation);
	const removeConversation = useChatStore((state) => state.removeConversation);
	const setSelectedConversationId = useChatStore((state) => state.setSelectedConversationId);
	const { socket } = useSocketContext();

	const openOrCreateDM = async (recipientId) => {
		setSubmitting(true);
		try {
			const conv = await apiRequest("/api/conversations/dm", {
				method: "POST",
				body: { recipientId },
			});
			upsertConversation(conv);
			socket?.emit("joinConversation", conv._id);
			setSelectedConversationId(conv._id);
			return conv;
		} catch (error) {
			toast.error(error.message);
			return null;
		} finally {
			setSubmitting(false);
		}
	};

	const createGroup = async ({ groupName, participantIds }) => {
		setSubmitting(true);
		try {
			const conv = await apiRequest("/api/conversations/group", {
				method: "POST",
				body: { groupName, participantIds },
			});
			upsertConversation(conv);
			socket?.emit("joinConversation", conv._id);
			setSelectedConversationId(conv._id);
			toast.success(`Created "${conv.groupName}"`);
			return conv;
		} catch (error) {
			toast.error(error.message);
			return null;
		} finally {
			setSubmitting(false);
		}
	};

	const updateGroup = async (conversationId, payload) => {
		setSubmitting(true);
		try {
			const conv = await apiRequest(`/api/conversations/${conversationId}/group`, {
				method: "PATCH",
				body: payload,
			});
			upsertConversation(conv);
			toast.success("Group updated");
			return conv;
		} catch (error) {
			toast.error(error.message);
			return null;
		} finally {
			setSubmitting(false);
		}
	};

	const leaveGroup = async (conversationId) => {
		setSubmitting(true);
		try {
			await apiRequest(`/api/conversations/${conversationId}/leave`, {
				method: "POST",
			});
			removeConversation(conversationId);
			toast.success("Left group");
			return true;
		} catch (error) {
			toast.error(error.message);
			return false;
		} finally {
			setSubmitting(false);
		}
	};

	return {
		submitting,
		openOrCreateDM,
		createGroup,
		updateGroup,
		leaveGroup,
	};
};

export default useConversationActions;
