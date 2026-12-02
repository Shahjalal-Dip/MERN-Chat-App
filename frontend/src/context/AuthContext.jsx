import { useCallback, useEffect, useState } from "react";
import { AuthContext } from "./authContextObject";
import { apiRequest } from "../lib/api";

const readStoredUser = () => {
	try {
		const raw = localStorage.getItem("chat-user");
		return raw ? JSON.parse(raw) : null;
	} catch {
		localStorage.removeItem("chat-user");
		return null;
	}
};

export const AuthContextProvider = ({ children }) => {
	const [authUser, setAuthUser] = useState(readStoredUser);
	const [checkingAuth, setCheckingAuth] = useState(true);

	const setSessionUser = useCallback((user) => {
		if (user) {
			try {
				localStorage.setItem("chat-user", JSON.stringify(user));
			} catch {
				// Ignore storage errors
			}
		} else {
			localStorage.removeItem("chat-user");
		}
		setAuthUser(user);
	}, []);

	const clearSession = useCallback(() => {
		localStorage.removeItem("chat-user");
		setAuthUser(null);
	}, []);

	useEffect(() => {
		let cancelled = false;
		const verifySession = async () => {
			try {
				const user = await apiRequest("/api/auth/me");
				if (!cancelled) {
					setSessionUser(user);
				}
			} catch {
				if (!cancelled) {
					clearSession();
				}
			} finally {
				if (!cancelled) {
					setCheckingAuth(false);
				}
			}
		};

		verifySession();
		return () => {
			cancelled = true;
		};
	}, [setSessionUser, clearSession]);

	return (
		<AuthContext.Provider value={{ authUser, checkingAuth, setSessionUser, clearSession }}>
			{children}
		</AuthContext.Provider>
	);
};
