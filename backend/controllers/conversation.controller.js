import mongoose from "mongoose";
import Conversation, { buildParticipantsKey } from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import User from "../models/user.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/AppError.js";
import { emitToUsers, isUserOnline } from "../socket/socket.js";
import {
	createGroupSchema,
	dmConversationSchema,
	objectIdSchema,
	updateGroupSchema,
} from "../validators/chat.validator.js";

export const formatConversationForUser = (conv, currentUserId) => {
	const obj = typeof conv.toObject === "function" ? conv.toObject() : { ...conv };
	const uid = currentUserId.toString();

	let unreadCount = 0;
	if (conv.unreadCounts instanceof Map) {
		unreadCount = conv.unreadCounts.get(uid) || 0;
	} else if (obj.unreadCounts && typeof obj.unreadCounts === "object") {
		unreadCount = obj.unreadCounts[uid] || 0;
	}

	const participants = (obj.participants || []).map((p) => ({
		...p,
		isOnline: isUserOnline(p._id),
	}));

	return {
		_id: obj._id,
		isGroup: Boolean(obj.isGroup),
		groupName: obj.groupName || "",
		groupAvatar: obj.groupAvatar || "",
		createdBy: obj.createdBy || null,
		admins: (obj.admins || []).map((a) => (a._id ? a._id.toString() : a.toString())),
		participants,
		lastMessage: obj.lastMessage || null,
		lastMessageAt: obj.lastMessageAt,
		unreadCount,
		createdAt: obj.createdAt,
		updatedAt: obj.updatedAt,
	};
};

const populateConversationQuery = (query) =>
	query
		.populate("participants", "_id fullName username gender profilePicture lastSeenAt")
		.populate({
			path: "lastMessage",
			populate: { path: "senderId", select: "_id fullName username profilePicture" },
		});

export const getConversations = asyncHandler(async (req, res) => {
	const userId = req.user._id;
	const conversations = await populateConversationQuery(
		Conversation.find({ participants: userId }).sort({ lastMessageAt: -1 })
	);

	res.status(200).json(conversations.map((conv) => formatConversationForUser(conv, userId)));
});

export const getOrCreateDMConversation = asyncHandler(async (req, res) => {
	const { recipientId } = dmConversationSchema.parse(req.body);
	const currentUserId = req.user._id.toString();

	if (recipientId === currentUserId) {
		throw new AppError("Cannot start a conversation with yourself", 400);
	}

	const recipient = await User.findById(recipientId).select("_id").lean();
	if (!recipient) {
		throw new AppError("Recipient user not found", 404);
	}

	const participantsKey = buildParticipantsKey(currentUserId, recipientId);
	let created = false;
	let conversation = await populateConversationQuery(Conversation.findOne({ participantsKey }));

	if (!conversation) {
		try {
			const newConv = await Conversation.create({
				isGroup: false,
				participants: [req.user._id, recipientId],
				participantsKey,
				lastMessageAt: new Date(),
			});
			created = true;
			conversation = await populateConversationQuery(Conversation.findById(newConv._id));
		} catch (error) {
			if (error.code === 11000) {
				conversation = await populateConversationQuery(Conversation.findOne({ participantsKey }));
			} else {
				throw error;
			}
		}
	}

	if (created && conversation) {
		emitToUsers([currentUserId], "conversationCreated", formatConversationForUser(conversation, currentUserId));
		emitToUsers([recipientId], "conversationCreated", formatConversationForUser(conversation, recipientId));
	}

	res.status(created ? 201 : 200).json(formatConversationForUser(conversation, currentUserId));
});

export const createGroupConversation = asyncHandler(async (req, res) => {
	const { groupName, participantIds } = createGroupSchema.parse(req.body);
	const creatorId = req.user._id.toString();

	const uniqueParticipantIds = [...new Set([creatorId, ...participantIds])];
	if (uniqueParticipantIds.length < 2) {
		throw new AppError("A group chat requires at least 2 members", 400);
	}

	const validUsersCount = await User.countDocuments({
		_id: mongoose.trusted({ $in: uniqueParticipantIds }),
	});
	if (validUsersCount !== uniqueParticipantIds.length) {
		throw new AppError("One or more selected participants do not exist", 400);
	}

	const created = await Conversation.create({
		isGroup: true,
		groupName,
		createdBy: req.user._id,
		admins: [req.user._id],
		participants: uniqueParticipantIds,
		lastMessageAt: new Date(),
	});

	const populated = await populateConversationQuery(Conversation.findById(created._id));

	for (const uid of uniqueParticipantIds) {
		emitToUsers([uid], "conversationCreated", formatConversationForUser(populated, uid));
	}

	res.status(201).json(formatConversationForUser(populated, creatorId));
});

export const updateGroupConversation = asyncHandler(async (req, res) => {
	const conversationId = objectIdSchema.parse(req.params.id);
	const { groupName, addParticipantIds, removeParticipantId } = updateGroupSchema.parse(req.body);
	const currentUserId = req.user._id.toString();

	const conversation = await Conversation.findById(conversationId);
	if (!conversation || !conversation.isGroup) {
		throw new AppError("Group conversation not found", 404);
	}

	const isAdmin = conversation.admins.some((a) => a.toString() === currentUserId);
	if (!isAdmin) {
		throw new AppError("Only group admins can update group settings", 403);
	}

	const previousParticipantIds = conversation.participants.map((p) => p.toString());

	if (groupName) {
		conversation.groupName = groupName;
	}

	if (addParticipantIds?.length) {
		const validCount = await User.countDocuments({
			_id: mongoose.trusted({ $in: addParticipantIds }),
		});
		if (validCount !== new Set(addParticipantIds).size) {
			throw new AppError("One or more users to add do not exist", 400);
		}
		const existingSet = new Set(conversation.participants.map((p) => p.toString()));
		for (const id of addParticipantIds) {
			if (!existingSet.has(id)) {
				conversation.participants.push(id);
				existingSet.add(id);
			}
		}
	}

	let removedUserId = null;
	if (removeParticipantId) {
		if (removeParticipantId === currentUserId) {
			throw new AppError("Use leave group to remove yourself", 400);
		}
		const exists = conversation.participants.some((p) => p.toString() === removeParticipantId);
		if (!exists) {
			throw new AppError("User is not a member of this group", 404);
		}
		conversation.participants = conversation.participants.filter(
			(p) => p.toString() !== removeParticipantId
		);
		conversation.admins = conversation.admins.filter(
			(a) => a.toString() !== removeParticipantId
		);
		conversation.unreadCounts?.delete?.(removeParticipantId);
		removedUserId = removeParticipantId;
	}

	await conversation.save();
	const populated = await populateConversationQuery(Conversation.findById(conversation._id));
	const currentParticipantIds = populated.participants.map((p) => p._id.toString());

	for (const uid of currentParticipantIds) {
		const eventName = previousParticipantIds.includes(uid)
			? "conversationUpdated"
			: "conversationCreated";
		emitToUsers([uid], eventName, formatConversationForUser(populated, uid));
	}

	if (removedUserId) {
		emitToUsers([removedUserId], "conversationRemoved", { conversationId });
	}

	res.status(200).json(formatConversationForUser(populated, currentUserId));
});

export const leaveGroupConversation = asyncHandler(async (req, res) => {
	const conversationId = objectIdSchema.parse(req.params.id);
	const currentUserId = req.user._id.toString();

	const conversation = await Conversation.findById(conversationId);
	if (!conversation || !conversation.isGroup) {
		throw new AppError("Group conversation not found", 404);
	}

	const isMember = conversation.participants.some((p) => p.toString() === currentUserId);
	if (!isMember) {
		throw new AppError("You are not a member of this group", 403);
	}

	conversation.participants = conversation.participants.filter((p) => p.toString() !== currentUserId);
	conversation.admins = conversation.admins.filter((a) => a.toString() !== currentUserId);
	conversation.unreadCounts?.delete?.(currentUserId);

	if (conversation.participants.length === 0) {
		await Promise.all([
			Message.deleteMany({ conversationId: conversation._id }),
			Conversation.deleteOne({ _id: conversation._id }),
		]);
		emitToUsers([currentUserId], "conversationRemoved", { conversationId });
		return res.status(200).json({ message: "Left and deleted empty group", conversationId });
	}

	if (conversation.admins.length === 0) {
		conversation.admins.push(conversation.participants[0]);
	}

	await conversation.save();
	const populated = await populateConversationQuery(Conversation.findById(conversation._id));
	const remainingIds = populated.participants.map((p) => p._id.toString());

	for (const uid of remainingIds) {
		emitToUsers([uid], "conversationUpdated", formatConversationForUser(populated, uid));
	}
	emitToUsers([currentUserId], "conversationRemoved", { conversationId });

	res.status(200).json({ message: "Left group successfully", conversationId });
});

export const markConversationAsRead = asyncHandler(async (req, res) => {
	const conversationId = objectIdSchema.parse(req.params.id);
	const userId = req.user._id;
	const userIdStr = userId.toString();

	const conversation = await Conversation.findOne({
		_id: conversationId,
		participants: userId,
	});
	if (!conversation) {
		throw new AppError("Conversation not found", 404);
	}

	const readAt = new Date();
	const unreadMessages = await Message.find({
		conversationId,
		senderId: mongoose.trusted({ $ne: userId }),
		"readBy.userId": mongoose.trusted({ $ne: userId }),
	})
		.select("_id")
		.lean();

	const messageIds = unreadMessages.map((m) => m._id.toString());

	if (messageIds.length > 0) {
		await Message.updateMany(
			{ _id: mongoose.trusted({ $in: messageIds }) },
			{ $push: { readBy: { userId, readAt } } }
		);
	}

	conversation.unreadCounts.set(userIdStr, 0);
	await conversation.save();

	const participantIds = conversation.participants.map((p) => p.toString());
	emitToUsers(participantIds, "messagesRead", {
		conversationId,
		userId: userIdStr,
		readAt,
		messageIds,
	});

	res.status(200).json({ conversationId, readAt, messageIds });
});
