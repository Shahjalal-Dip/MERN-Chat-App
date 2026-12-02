import { useEffect, useState } from "react";
import io from "socket.io-client";
import { SocketContext } from "./socketContextObject";
import { useAuthContext } from "../hooks/useAuthContext";

export const SocketContextProvider = ({ children }) => {
	const [socket, setSocket] = useState(null);
	const [onlineUsers, setOnlineUsers] = useState([]);
	const [lastSeenMap, setLastSeenMap] = useState({});
	const [connectionStatus, setConnectionStatus] = useState("disconnected");
	const { authUser } = useAuthContext();

	const authUserId = authUser?._id;

	useEffect(() => {
		if (!authUserId) {
			setSocket(null);
			setOnlineUsers([]);
			setConnectionStatus("disconnected");
			return undefined;
		}

		setConnectionStatus("connecting");
		const socketUrl = import.meta.env.VITE_SERVER_URL || window.location.origin;
		const clientSocket = io(socketUrl, {
			withCredentials: true,
			reconnection: true,
			reconnectionDelay: 1000,
			reconnectionDelayMax: 5000,
		});

		setSocket(clientSocket);

		clientSocket.on("connect", () => {
			setConnectionStatus("connected");
		});

		clientSocket.on("disconnect", () => {
			setConnectionStatus("disconnected");
		});

		clientSocket.io.on("reconnect_attempt", () => {
			setConnectionStatus("connecting");
		});

		clientSocket.on("connect_error", () => {
			setConnectionStatus("disconnected");
		});

		clientSocket.on("getOnlineUsers", (users) => {
			setOnlineUsers(users || []);
		});

		clientSocket.on("userLastSeen", ({ userId, lastSeenAt }) => {
			setLastSeenMap((prev) => ({ ...prev, [userId]: lastSeenAt }));
		});

		return () => {
			clientSocket.removeAllListeners();
			clientSocket.close();
		};
	}, [authUserId]);

	return (
		<SocketContext.Provider value={{ socket, onlineUsers, lastSeenMap, connectionStatus }}>
			{children}
		</SocketContext.Provider>
	);
};
