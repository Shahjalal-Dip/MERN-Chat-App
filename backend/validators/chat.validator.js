import mongoose from "mongoose";
import { z } from "zod";

export const objectIdSchema = z
	.string({ required_error: "ID is required" })
	.refine((val) => mongoose.Types.ObjectId.isValid(val), "Invalid ID format");

export const dmConversationSchema = z.object({
	recipientId: objectIdSchema,
});

export const createGroupSchema = z.object({
	groupName: z
		.string({ required_error: "Group name is required" })
		.trim()
		.min(2, "Group name must be at least 2 characters")
		.max(80, "Group name must be at most 80 characters"),
	participantIds: z
		.array(objectIdSchema)
		.min(1, "Select at least 1 other member for a group")
		.max(50, "Group cannot exceed 50 members"),
});

export const updateGroupSchema = z.object({
	groupName: z
		.string()
		.trim()
		.min(2, "Group name must be at least 2 characters")
		.max(80, "Group name must be at most 80 characters")
		.optional(),
	addParticipantIds: z.array(objectIdSchema).max(50).optional(),
	removeParticipantId: objectIdSchema.optional(),
});

export const sendMessageSchema = z.object({
	message: z.string().trim().max(4000, "Message cannot exceed 4000 characters").optional().default(""),
	clientMessageId: z.string().trim().max(100).optional(),
});

export const editMessageSchema = z.object({
	message: z
		.string({ required_error: "Message text is required" })
		.trim()
		.min(1, "Message cannot be empty")
		.max(4000, "Message cannot exceed 4000 characters"),
});

export const reactionSchema = z.object({
	emoji: z
		.string({ required_error: "Emoji is required" })
		.trim()
		.min(1, "Emoji is required")
		.max(16, "Invalid emoji"),
});

export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
