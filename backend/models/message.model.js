import mongoose from "mongoose";

const attachmentSchema = new mongoose.Schema(
	{
		url: { type: String, required: true },
		originalName: { type: String, required: true },
		mimeType: { type: String, required: true },
		size: { type: Number, required: true },
		kind: { type: String, enum: ["image", "file"], required: true },
	},
	{ _id: false }
);

const reactionSchema = new mongoose.Schema(
	{
		emoji: { type: String, required: true, maxlength: 16 },
		userId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			required: true,
		},
	},
	{ _id: false }
);

const readReceiptSchema = new mongoose.Schema(
	{
		userId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			required: true,
		},
		readAt: { type: Date, default: Date.now },
	},
	{ _id: false }
);

const deliveryReceiptSchema = new mongoose.Schema(
	{
		userId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			required: true,
		},
		deliveredAt: { type: Date, default: Date.now },
	},
	{ _id: false }
);

const messageSchema = new mongoose.Schema(
	{
		conversationId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Conversation",
			required: true,
		},
		senderId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			required: true,
		},
		receiverId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			default: null,
		},
		message: {
			type: String,
			trim: true,
			maxlength: 4000,
			default: "",
		},
		attachments: {
			type: [attachmentSchema],
			default: [],
		},
		reactions: {
			type: [reactionSchema],
			default: [],
		},
		deliveredTo: {
			type: [deliveryReceiptSchema],
			default: [],
		},
		readBy: {
			type: [readReceiptSchema],
			default: [],
		},
		editedAt: {
			type: Date,
			default: null,
		},
		deletedAt: {
			type: Date,
			default: null,
		},
		clientMessageId: {
			type: String,
			trim: true,
			maxlength: 100,
			default: undefined,
		},
	},
	{ timestamps: true }
);

messageSchema.index({ conversationId: 1, createdAt: -1, _id: -1 });
messageSchema.index({ senderId: 1, clientMessageId: 1 }, { unique: true, sparse: true });

const Message = mongoose.model("Message", messageSchema);

export default Message;
