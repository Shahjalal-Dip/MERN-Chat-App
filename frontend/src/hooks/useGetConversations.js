import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { apiRequest } from "../lib/api";
import useChatStore from "../zustand/useChatStore";

const useGetConversations = () => {
	const [loading, setLoading] = useState(false);
	const conversations = useChatStore((state) => state.conversations);
	const users = useChatStore((state) => state.users);
	const setConversations = useChatStore((state) => state.setConversations);
	const setUsers = useChatStore((state) => state.setUsers);

	const refresh = useCallback(async () => {
		setLoading(true);
		try {
			const [convData, userData] = await Promise.all([
				apiRequest("/api/conversations"),
				apiRequest("/api/users?limit=100"),
			]);
			setConversations(convData);
			setUsers(userData);
		} catch (error) {
			toast.error(error.message);
		} finally {
			setLoading(false);
		}
	}, [setConversations, setUsers]);

	useEffect(() => {
		refresh();
	}, [refresh]);

	return { loading, conversations, users, refresh };
};

export default useGetConversations;
