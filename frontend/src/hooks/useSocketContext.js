import { useContext } from "react";
import { SocketContext } from "../context/socketContextObject";

export const useSocketContext = () => {
	const context = useContext(SocketContext);
	if (!context) {
		throw new Error("useSocketContext must be used within SocketContextProvider");
	}
	return context;
};
