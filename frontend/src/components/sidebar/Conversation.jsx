import Avatar from "../common/Avatar";
import { useAuthContext } from "../../hooks/useAuthContext";
import { useSocketContext } from "../../hooks/useSocketContext";
import useChatStore from "../../zustand/useChatStore";
import { formatRelativeTime } from "../../utils/extractTime";

const getLastMessagePreview = (lastMessage, currentUserId, isGroup) => {
	if (!lastMessage) return "No messages yet";
	if (lastMessage.deletedAt) return "This message was deleted";

	const senderId =
		typeof lastMessage.senderId === "object" ? lastMessage.senderId?._id : lastMessage.senderId;
	const senderName =
		typeof lastMessage.senderId === "object" ? lastMessage.senderId?.fullName?.split(" ")[0] : "";

	let prefix = "";
	if (senderId === currentUserId) {
		prefix = "You: ";
	} else if (isGroup && senderName) {
		prefix = `${senderName}: `;
	}

	if (lastMessage.message) {
		return `${prefix}${lastMessage.message}`;
	}
	const count = lastMessage.attachments?.length || 0;
	if (count > 0) {
		return `${prefix}${count === 1 ? "Sent an attachment" : `Sent ${count} attachments`}`;
	}
	return "No messages yet";
};

const Conversation = ({ conversation, onSelect }) => {
	const { authUser } = useAuthContext();
	const { onlineUsers } = useSocketContext();
	const selectedConversationId = useChatStore((state) => state.selectedConversationId);
	const typingMap = useChatStore((state) => state.typingByConversation[conversation._id]);

	const isSelected = selectedConversationId === conversation._id;
	const otherUser = !conversation.isGroup
		? conversation.participants.find((p) => p._id !== authUser._id) || conversation.participants[0]
		: null;

	const title = conversation.isGroup ? conversation.groupName : otherUser?.fullName || "Unknown";
	const avatarSrc = conversation.isGroup ? conversation.groupAvatar : otherUser?.profilePicture;
	const isOnline = !conversation.isGroup && otherUser ? onlineUsers.includes(otherUser._id) : false;

	const typingNames = typingMap ? Object.values(typingMap) : [];
	const previewText =
		typingNames.length > 0
			? `${typingNames[0]} is typing…`
			: getLastMessagePreview(conversation.lastMessage, authUser._id, conversation.isGroup);

	const unreadCount = conversation.unreadCount || 0;

	return (
		<button
			type='button'
			onClick={() => onSelect(conversation._id)}
			className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors ${
				isSelected
					? "bg-sky-600/30 border border-sky-500/40"
					: "hover:bg-slate-800/70 border border-transparent"
			}`}
		>
			<Avatar
				src={avatarSrc}
				name={title}
				isOnline={isOnline}
				isGroup={conversation.isGroup}
			/>

			<div className='flex-1 min-w-0'>
				<div className='flex items-center justify-between gap-2'>
					<span className='font-semibold text-sm text-slate-100 truncate flex items-center gap-1.5'>
						{title}
						{conversation.isGroup && (
							<span className='badge badge-xs bg-slate-700 text-slate-300 border-0'>
								Group
							</span>
						)}
					</span>
					<span className='text-[11px] text-slate-400 shrink-0'>
						{formatRelativeTime(conversation.lastMessageAt)}
					</span>
				</div>

				<div className='flex items-center justify-between gap-2 mt-0.5'>
					<p
						className={`text-xs truncate ${
							typingNames.length > 0
								? "text-sky-400 font-medium"
								: unreadCount > 0
									? "text-slate-100 font-medium"
									: "text-slate-400"
						}`}
					>
						{previewText}
					</p>
					{unreadCount > 0 && (
						<span className='min-w-5 h-5 px-1.5 rounded-full bg-sky-500 text-slate-950 text-[11px] font-bold inline-flex items-center justify-center shrink-0'>
							{unreadCount > 99 ? "99+" : unreadCount}
						</span>
					)}
				</div>
			</div>
		</button>
	);
};

export default Conversation;
