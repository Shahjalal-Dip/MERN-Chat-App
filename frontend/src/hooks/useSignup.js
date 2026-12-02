import { useState } from "react";
import toast from "react-hot-toast";
import { useAuthContext } from "./useAuthContext";
import { apiRequest } from "../lib/api";

const useSignup = () => {
	const [loading, setLoading] = useState(false);
	const { setSessionUser } = useAuthContext();

	const signup = async ({ fullName, username, password, confirmPassword, gender }) => {
		const trimmedFullName = fullName.trim();
		const trimmedUsername = username.trim();

		if (!trimmedFullName || !trimmedUsername || !password || !confirmPassword || !gender) {
			toast.error("Please fill in all fields");
			return false;
		}
		if (password !== confirmPassword) {
			toast.error("Passwords do not match");
			return false;
		}
		if (password.length < 6) {
			toast.error("Password must be at least 6 characters");
			return false;
		}

		setLoading(true);
		try {
			const data = await apiRequest("/api/auth/signup", {
				method: "POST",
				body: {
					fullName: trimmedFullName,
					username: trimmedUsername,
					password,
					confirmPassword,
					gender,
				},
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

	return { loading, signup };
};

export default useSignup;
