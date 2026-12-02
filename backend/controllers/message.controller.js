import mongoose from "mongoose";
import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/AppError.js";
import { cleanupUploadedFiles, deleteStoredUploadByUrl } from "../middleware/upload.js";
import { emitToUsers, isUserOnline } from "../socket/socket.js";
import {
	editMessageSchema,
	escapeRegex,
	objectIdSchema,
	reactionSchema,
	sendMessageSchema,
} from "../validators/chat.validator.js";

const populateMessage = (query) =>
	query.populate("senderId", "_id fullName username profilePicture");

export const sendMessage = asyncHandler(async (req, res) => {
	const files = req.files || [];
	try {
		const conversationId = objectIdSchema.parse(req.params.conversationId);
		const { message, clientMessageId } = sendMessageSchema.parse(req.body);
		const senderId = req.user._id;
		const senderIdStr = senderId.toString();

		if (!message && files.length === 0) {
			throw new AppError("Message text or at least one attachment is required", 400);
		}

		const conversation = await Conversation.findOne({
			_id: conversationId,
			participants: senderId,
		});

		if (!conversation) {
			throw new AppError("Conversation not found", 404);
		}

		if (clientMessageId) {
			const existing = await populateMessage(
				Message.findOne({ senderId, clientMessageId })
			).lean();
			if (existing) {
				await cleanupUploadedFiles(files);
				return res.status(200).json(existing);
			}
		}

		const attachments = files.map((file) => ({
			url: `/uploads/${file.filename}`,
			originalName: file.originalname,
			mimeType: file.mimetype,
			size: file.size,
			kind: file.mimetype.startsWith("image/") ? "image" : "file",
		}));

		const otherParticipantIds = conversation.participants
			.map((p) => p.toString())
			.filter((id) => id !== senderIdStr);

		const receiverId = !conversation.isGroup ? otherParticipantIds[0] || null : null;
		const now = new Date();
		const deliveredTo = otherParticipantIds
			.filter((id) => isUserOnline(id))
			.map((id) => ({ userId: id, deliveredAt: now }));

		const createdMessage = await Message.create({
			conversationId: conversation._id,
			senderId,
			receiverId,
			message,
			attachments,
			deliveredTo,
			...(clientMessageId ? { clientMessageId } : {}),
		});

		conversation.lastMessage = createdMessage._id;
		conversation.lastMessageAt = createdMessage.createdAt;
		for (const uid of otherParticipantIds) {
			const currentUnread = conversation.unreadCounts.get(uid) || 0;
			conversation.unreadCounts.set(uid, currentUnread + 1);
		}
		await conversation.save();

		const populatedMessage = await populateMessage(Message.findById(createdMessage._id)).lean();

		const participantIds = conversation.participants.map((p) => p.toString());
		emitToUsers(participantIds, "newMessage", populatedMessage);

		return res.status(201).json(populatedMessage);
	} catch (error) {
		await cleanupUploadedFiles(files);
		throw error;
	}
});

export const getMessages = asyncHandler(async (req, res) => {
	const conversationId = objectIdSchema.parse(req.params.conversationId);
	const userId = req.user._id;
	const rawLimit = Number.parseInt(req.query.limit, 10);
	const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 30;
	const before = typeof req.query.before === "string" && req.query.before ? req.query.before : null;

	const conversation = await Conversation.findOne({
		_id: conversationId,
		participants: userId,
	})
		.select("_id")
		.lean();

	if (!conversation) {
		throw new AppError("Conversation not found", 404);
	}

	const filter = { conversationId };
	if (before) {
		const beforeId = objectIdSchema.parse(before);
		filter._id = mongoose.trusted({ $lt: beforeId });
	}

	const docs = await populateMessage(
		Message.find(filter).sort({ _id: -1 }).limit(limit + 1)
	).lean();

	const hasMore = docs.length > limit;
	const pageDocs = hasMore ? docs.slice(0, limit) : docs;
	const messages = pageDocs.reverse();
	const nextCursor = hasMore && messages.length > 0 ? messages[0]._id.toString() : null;

	res.status(200).json({
		messages,
		hasMore,
		nextCursor,
	});
});

export const searchMessages = asyncHandler(async (req, res) => {
	const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
	if (!q) {
		throw new AppError("Search query 'q' is required", 400);
	}
	if (q.length > 100) {
		throw new AppError("Search query cannot exceed 100 characters", 400);
	}

	const rawLimit = Number.parseInt(req.query.limit, 10);
	const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 50) : 20;
	const userId = req.user._id;

	let conversationFilter;
	if (typeof req.query.conversationId === "string" && req.query.conversationId) {
		const convId = objectIdSchema.parse(req.query.conversationId);
		const isMember = await Conversation.exists({ _id: convId, participants: userId });
		if (!isMember) {
			throw new AppError("Conversation not found", 404);
		}
		conversationFilter = convId;
	} else {
		const userConvs = await Conversation.find({ participants: userId }).select("_id").lean();
		conversationFilter = mongoose.trusted({ $in: userConvs.map((c) => c._id) });
	}

	const results = await populateMessage(
		Message.find({
			conversationId: conversationFilter,
			deletedAt: null,
			message: mongoose.trusted({ $regex: escapeRegex(q), $options: "i" }),
		})
			.sort({ createdAt: -1 })
			.limit(limit)
	).lean();

	res.status(200).json(results);
});

export const editMessage = asyncHandler(async (req, res) => {
	const messageId = objectIdSchema.parse(req.params.messageId);
	const { message: nextText } = editMessageSchema.parse(req.body);
	const userId = req.user._id;

	const msg = await Message.findById(messageId);
	if (!msg) {
		throw new AppError("Message not found", 404);
	}
	if (!msg.senderId.equals(userId)) {
		throw new AppError("You can only edit your own messages", 403);
	}
	if (msg.deletedAt) {
		throw new AppError("Cannot edit a deleted message", 400);
	}

	msg.message = nextText;
	msg.editedAt = new Date();
	await msg.save();

	const updated = await populateMessage(Message.findById(msg._id)).lean();
	const conv = await Conversation.findById(msg.conversationId).select("participants").lean();
	if (conv) {
		emitToUsers(
			conv.participants.map((p) => p.toString()),
			"messageUpdated",
			updated
		);
	}

	res.status(200).json(updated);
});

export const deleteMessage = asyncHandler(async (req, res) => {
	const messageId = objectIdSchema.parse(req.params.messageId);
	const userId = req.user._id;

	const msg = await Message.findById(messageId);
	if (!msg) {
		throw new AppError("Message not found", 404);
	}
	if (!msg.senderId.equals(userId)) {
		throw new AppError("You can only delete your own messages", 403);
	}
	if (msg.deletedAt) {
		return res.status(200).json({
			_id: msg._id,
			conversationId: msg.conversationId,
			deletedAt: msg.deletedAt,
		});
	}

	const attachmentUrls = (msg.attachments || []).map((a) => a.url);
	msg.message = "";
	msg.attachments = [];
	msg.reactions = [];
	msg.deletedAt = new Date();
	await msg.save();

	await Promise.all(attachmentUrls.map((url) => deleteStoredUploadByUrl(url)));

	const payload = {
		_id: msg._id,
		conversationId: msg.conversationId,
		deletedAt: msg.deletedAt,
	};

	const conv = await Conversation.findById(msg.conversationId).select("participants").lean();
	if (conv) {
		emitToUsers(
			conv.participants.map((p) => p.toString()),
			"messageDeleted",
			payload
		);
	}

	res.status(200).json(payload);
});

export const toggleReaction = asyncHandler(async (req, res) => {
	const messageId = objectIdSchema.parse(req.params.messageId);
	const { emoji } = reactionSchema.parse(req.body);
	const userId = req.user._id;

	const msg = await Message.findById(messageId);
	if (!msg) {
		throw new AppError("Message not found", 404);
	}
	if (msg.deletedAt) {
		throw new AppError("Cannot react to a deleted message", 400);
	}

	const conv = await Conversation.findOne({
		_id: msg.conversationId,
		participants: userId,
	})
		.select("participants")
		.lean();

	if (!conv) {
		throw new AppError("Forbidden - Not a participant in this conversation", 403);
	}

	const existingIdx = msg.reactions.findIndex(
		(r) => r.emoji === emoji && r.userId.equals(userId)
	);
	if (existingIdx >= 0) {
		msg.reactions.splice(existingIdx, 1);
	} else {
		msg.reactions.push({ emoji, userId });
	}
	await msg.save();

	const payload = {
		conversationId: msg.conversationId,
		messageId: msg._id,
		reactions: msg.reactions,
	};

	emitToUsers(
		conv.participants.map((p) => p.toString()),
		"messageReaction",
		payload
	);

	res.status(200).json(payload);
});
