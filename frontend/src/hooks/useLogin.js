import { useState } from "react";
import toast from "react-hot-toast";
import { useAuthContext } from "./useAuthContext";
import { apiRequest } from "../lib/api";

const useLogin = () => {
	const [loading, setLoading] = useState(false);
	const { setSessionUser } = useAuthContext();

	const login = async (username, password) => {
		const trimmedUsername = username.trim();
		if (!trimmedUsername || !password) {
			toast.error("Please fill in all fields");
			return false;
		}

		setLoading(true);
		try {
			const data = await apiRequest("/api/auth/login", {
				method: "POST",
				body: { username: trimmedUsername, password },
			});
			setSessionUser(data);
			return true;
		} catch (error) {
			toast.error(error.message);
			return false;
		} finally {
			setLoading(false);
		}
	};

	return { loading, login };
};

export default useLogin;
