import { Server } from "socket.io";
import cookie from "cookie";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import { corsOriginHandler, env } from "../config/env.js";
import logger from "../config/logger.js";
import User from "../models/user.model.js";
import Conversation from "../models/conversation.model.js";

let ioInstance = null;
const userSocketMap = new Map(); // Map<userId, Set<socketId>>

export const getOnlineUserIds = () => Array.from(userSocketMap.keys());

export const isUserOnline = (userId) => userSocketMap.has(userId?.toString());

export const getIO = () => ioInstance;

export const emitToUser = (userId, event, payload) => {
	if (!ioInstance || !userId) return;
	ioInstance.to(`user:${userId.toString()}`).emit(event, payload);
};

export const emitToUsers = (userIds, event, payload) => {
	if (!ioInstance || !Array.isArray(userIds) || userIds.length === 0) return;
	const rooms = [...new Set(userIds.map((id) => `user:${id.toString()}`))];
	ioInstance.to(rooms).emit(event, payload);
};

export const emitToConversation = (conversationId, event, payload) => {
	if (!ioInstance || !conversationId) return;
	ioInstance.to(`conversation:${conversationId.toString()}`).emit(event, payload);
};

export const initSocket = (httpServer) => {
	userSocketMap.clear();

	const io = new Server(httpServer, {
		cors: {
			origin: corsOriginHandler,
			methods: ["GET", "POST"],
			credentials: true,
		},
		pingTimeout: 20000,
		pingInterval: 25000,
	});

	io.use(async (socket, next) => {
		try {
			const rawCookie = socket.handshake.headers?.cookie || "";
			const parsedCookies = cookie.parse(rawCookie);
			const token = parsedCookies.jwt;

			if (!token) {
				return next(new Error("Unauthorized - No token provided"));
			}

			const decoded = jwt.verify(token, env.JWT_SECRET);
			if (!decoded?.userId) {
				return next(new Error("Unauthorized - Invalid token"));
			}

			const user = await User.findById(decoded.userId).select("_id fullName username profilePicture");
			if (!user) {
				return next(new Error("Unauthorized - User not found"));
			}

			socket.userId = user._id.toString();
			socket.user = user;
			return next();
		} catch (error) {
			logger.warn({ err: error.message }, "Socket authentication rejected");
			return next(new Error("Unauthorized - Authentication failed"));
		}
	});

	io.on("connection", async (socket) => {
		const userId = socket.userId;
		logger.debug({ userId, socketId: socket.id }, "Socket connected");

		socket.join(`user:${userId}`);

		if (!userSocketMap.has(userId)) {
			userSocketMap.set(userId, new Set());
		}
		const sockets = userSocketMap.get(userId);
		const becameOnline = sockets.size === 0;
		sockets.add(socket.id);

		try {
			const conversations = await Conversation.find({ participants: userId }).select("_id").lean();
			for (const conv of conversations) {
				socket.join(`conversation:${conv._id.toString()}`);
			}
		} catch (error) {
			logger.error({ err: error.message, userId }, "Failed to join conversation rooms");
		}

		if (becameOnline) {
			io.emit("getOnlineUsers", getOnlineUserIds());
		} else {
			socket.emit("getOnlineUsers", getOnlineUserIds());
		}

		socket.on("joinConversation", async (conversationId) => {
			try {
				if (!conversationId || !mongoose.Types.ObjectId.isValid(conversationId)) return;
				const isMember = await Conversation.exists({
					_id: conversationId,
					participants: userId,
				});
				if (isMember) {
					socket.join(`conversation:${conversationId}`);
				}
			} catch (error) {
				logger.warn({ err: error.message, userId, conversationId }, "joinConversation failed");
			}
		});

		socket.on("typing", ({ conversationId } = {}) => {
			if (!conversationId || !socket.rooms.has(`conversation:${conversationId}`)) return;
			socket.to(`conversation:${conversationId}`).emit("typing", {
				conversationId,
				userId,
				fullName: socket.user.fullName,
			});
		});

		socket.on("stopTyping", ({ conversationId } = {}) => {
			if (!conversationId || !socket.rooms.has(`conversation:${conversationId}`)) return;
			socket.to(`conversation:${conversationId}`).emit("stopTyping", {
				conversationId,
				userId,
			});
		});

		socket.on("disconnect", async () => {
			logger.debug({ userId, socketId: socket.id }, "Socket disconnected");
			const activeSockets = userSocketMap.get(userId);
			if (!activeSockets) return;

			activeSockets.delete(socket.id);
			if (activeSockets.size === 0) {
				userSocketMap.delete(userId);
				const lastSeenAt = new Date();
				io.emit("getOnlineUsers", getOnlineUserIds());
				io.emit("userLastSeen", { userId, lastSeenAt });
				try {
					await User.findByIdAndUpdate(userId, { lastSeenAt });
				} catch (error) {
					logger.warn({ err: error.message, userId }, "Failed to update lastSeenAt");
				}
			}
		});
	});

	ioInstance = io;
	return io;
};

export const closeSocket = async () => {
	if (ioInstance) {
		await new Promise((resolve) => ioInstance.close(resolve));
		ioInstance = null;
		userSocketMap.clear();
	}
};
