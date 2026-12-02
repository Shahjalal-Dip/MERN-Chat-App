import { useState } from "react";
import toast from "react-hot-toast";
import { apiRequest } from "../lib/api";
import { useAuthContext } from "./useAuthContext";
import useChatStore from "../zustand/useChatStore";

const createClientMessageId = () => {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
		return crypto.randomUUID();
	}
	return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

const useSendMessage = () => {
	const [loading, setLoading] = useState(false);
	const { authUser } = useAuthContext();
	const selectedConversationId = useChatStore((state) => state.selectedConversationId);
	const addOrReplaceMessage = useChatStore((state) => state.addOrReplaceMessage);
	const markMessageFailed = useChatStore((state) => state.markMessageFailed);

	const sendMessage = async ({ text = "", files = [], retryClientMessageId = null }) => {
		const trimmed = text.trim();
		if (!selectedConversationId || (!trimmed && files.length === 0)) return false;

		const clientMessageId = retryClientMessageId || createClientMessageId();
		const previewUrls = files.map((file) => URL.createObjectURL(file));

		const optimisticMessage = {
			_id: clientMessageId,
			clientMessageId,
			conversationId: selectedConversationId,
			senderId: authUser,
			message: trimmed,
			attachments: files.map((file, idx) => ({
				url: previewUrls[idx],
				originalName: file.name,
				mimeType: file.type,
				size: file.size,
				kind: file.type.startsWith("image/") ? "image" : "file",
			})),
			reactions: [],
			deliveredTo: [],
			readBy: [],
			createdAt: new Date().toISOString(),
			optimistic: true,
			failed: false,
		};

		addOrReplaceMessage(selectedConversationId, optimisticMessage);
		setLoading(true);

		try {
			let data;
			if (files.length > 0) {
				const formData = new FormData();
				formData.append("message", trimmed);
				formData.append("clientMessageId", clientMessageId);
				for (const file of files) {
					formData.append("attachments", file);
				}
				data = await apiRequest(`/api/messages/${selectedConversationId}`, {
					method: "POST",
					body: formData,
				});
			} else {
				data = await apiRequest(`/api/messages/${selectedConversationId}`, {
					method: "POST",
					body: { message: trimmed, clientMessageId },
				});
			}

			addOrReplaceMessage(selectedConversationId, data);
			return true;
		} catch (error) {
			markMessageFailed(selectedConversationId, clientMessageId);
			toast.error(error.message);
			return false;
		} finally {
			previewUrls.forEach((url) => URL.revokeObjectURL(url));
			setLoading(false);
		}
	};

	return { sendMessage, loading };
};

export default useSendMessage;
