import toast from "react-hot-toast";
import { apiRequest } from "../lib/api";
import useChatStore from "../zustand/useChatStore";

const useMessageActions = () => {
	const updateMessage = useChatStore((state) => state.updateMessage);
	const markMessageDeleted = useChatStore((state) => state.markMessageDeleted);
	const updateMessageReactions = useChatStore((state) => state.updateMessageReactions);

	const editMessage = async (messageId, message) => {
		try {
			const updated = await apiRequest(`/api/messages/${messageId}`, {
				method: "PATCH",
				body: { message },
			});
			updateMessage(updated);
			return true;
		} catch (error) {
			toast.error(error.message);
			return false;
		}
	};

	const deleteMessage = async (messageId) => {
		try {
			const deleted = await apiRequest(`/api/messages/${messageId}`, {
				method: "DELETE",
			});
			markMessageDeleted(deleted);
			return true;
		} catch (error) {
			toast.error(error.message);
			return false;
		}
	};

	const toggleReaction = async (messageId, emoji) => {
		try {
			const result = await apiRequest(`/api/messages/${messageId}/reactions`, {
				method: "POST",
				body: { emoji },
			});
			updateMessageReactions(result);
			return true;
		} catch (error) {
			toast.error(error.message);
			return false;
		}
	};

	return { editMessage, deleteMessage, toggleReaction };
};

export default useMessageActions;
