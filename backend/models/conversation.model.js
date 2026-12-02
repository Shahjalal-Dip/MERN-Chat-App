import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
	{
		isGroup: {
			type: Boolean,
			default: false,
			index: true,
		},
		groupName: {
			type: String,
			trim: true,
			maxlength: 80,
			default: "",
		},
		groupAvatar: {
			type: String,
			default: "",
		},
		createdBy: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			default: null,
		},
		admins: [
			{
				type: mongoose.Schema.Types.ObjectId,
				ref: "User",
			},
		],
		participants: [
			{
				type: mongoose.Schema.Types.ObjectId,
				ref: "User",
				required: true,
			},
		],
		participantsKey: {
			type: String,
			default: undefined,
		},
		lastMessage: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Message",
			default: null,
		},
		lastMessageAt: {
			type: Date,
			default: Date.now,
		},
		unreadCounts: {
			type: Map,
			of: Number,
			default: {},
		},
	},
	{ timestamps: true }
);

conversationSchema.index({ participants: 1, lastMessageAt: -1 });
conversationSchema.index({ participantsKey: 1 }, { unique: true, sparse: true });

export const buildParticipantsKey = (userIdA, userIdB) => {
	return [userIdA.toString(), userIdB.toString()].sort().join(":");
};

const Conversation = mongoose.model("Conversation", conversationSchema);

export default Conversation;
