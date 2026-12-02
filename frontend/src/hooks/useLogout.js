import { useState } from "react";
import toast from "react-hot-toast";
import { useAuthContext } from "./useAuthContext";
import { apiRequest } from "../lib/api";
import useChatStore from "../zustand/useChatStore";

const useLogout = () => {
	const [loading, setLoading] = useState(false);
	const { clearSession } = useAuthContext();
	const resetChatState = useChatStore((state) => state.resetChatState);

	const logout = async () => {
		setLoading(true);
		try {
			await apiRequest("/api/auth/logout", { method: "POST" });
			resetChatState();
			clearSession();
		} catch (error) {
			toast.error(error.message);
		} finally {
			setLoading(false);
		}
	};

	return { loading, logout };
};

export default useLogout;
