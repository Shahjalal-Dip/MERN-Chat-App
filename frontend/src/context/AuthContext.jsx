import { useCallback, useEffect, useState } from "react";
import { AuthContext } from "./authContextObject";
import { apiRequest } from "../lib/api";

const readStoredUser = () => {
	try {
		const raw = localStorage.getItem("chat-user");
		const parsed = raw ? JSON.parse(raw) : null;
		if (parsed && typeof parsed === "object" && parsed._id) {
			return parsed;
		}
		localStorage.removeItem("chat-user");
		return null;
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
					if (user && typeof user === "object" && user._id) {
						setSessionUser(user);
					} else {
						clearSession();
					}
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
