import { useEffect, useState } from "react";
import { IoArrowBack, IoInformationCircleOutline, IoSearchSharp } from "react-icons/io5";
import { TiMessages } from "react-icons/ti";
import { useAuthContext } from "../../hooks/useAuthContext";
import { useSocketContext } from "../../hooks/useSocketContext";
import useChatStore from "../../zustand/useChatStore";
import { formatLastSeen } from "../../utils/extractTime";
import Avatar from "../common/Avatar";
import GroupDetailsModal from "./GroupDetailsModal";
import MessageInput from "./MessageInput";
import Messages from "./Messages";
import MessageSearchBar from "./MessageSearchBar";

const NoChatSelected = () => {
	const { authUser } = useAuthContext();
	return (
		<div className='flex items-center justify-center w-full h-full p-6'>
			<div className='text-center text-slate-200 flex flex-col items-center gap-3 max-w-sm'>
				<div className='w-16 h-16 rounded-2xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-400'>
					<TiMessages className='text-4xl' aria-hidden='true' />
				</div>
				<h2 className='text-xl font-semibold'>Welcome, {authUser.fullName}</h2>
				<p className='text-sm text-slate-400'>
					Select a conversation from the sidebar or create a new group chat to start messaging in real time.
				</p>
			</div>
		</div>
	);
};

const MessageContainer = ({ className = "" }) => {
	const { authUser } = useAuthContext();
	const { onlineUsers, lastSeenMap } = useSocketContext();

	const conversations = useChatStore((state) => state.conversations);
	const selectedConversationId = useChatStore((state) => state.selectedConversationId);
	const setSelectedConversationId = useChatStore((state) => state.setSelectedConversationId);
	const typingMap = useChatStore((state) => state.typingByConversation[selectedConversationId]);

	const [showSearch, setShowSearch] = useState(false);
	const [showGroupDetails, setShowGroupDetails] = useState(false);
	const [highlightedMessageId, setHighlightedMessageId] = useState(null);

	const selectedConversation = conversations.find((c) => c._id === selectedConversationId) || null;

	useEffect(() => {
		setShowSearch(false);
		setShowGroupDetails(false);
		setHighlightedMessageId(null);
	}, [selectedConversationId]);

	if (!selectedConversation) {
		return (
			<section className={`flex-1 flex flex-col bg-slate-950/50 h-full ${className}`}>
				<NoChatSelected />
			</section>
		);
	}

	const otherUser = !selectedConversation.isGroup
		? selectedConversation.participants.find((p) => p._id !== authUser._id) ||
			selectedConversation.participants[0]
		: null;

	const title = selectedConversation.isGroup
		? selectedConversation.groupName
		: otherUser?.fullName || "Unknown";
	const avatarSrc = selectedConversation.isGroup
		? selectedConversation.groupAvatar
		: otherUser?.profilePicture;
	const isOnline =
		!selectedConversation.isGroup && otherUser ? onlineUsers.includes(otherUser._id) : false;

	const typingNames = typingMap ? Object.values(typingMap) : [];
	let subtitle = "";
	if (typingNames.length > 0) {
		subtitle = `${typingNames[0]} is typing…`;
	} else if (selectedConversation.isGroup) {
		subtitle = `${selectedConversation.participants.length} members`;
	} else if (isOnline) {
		subtitle = "Online";
	} else {
		const seenDate = lastSeenMap[otherUser?._id] || otherUser?.lastSeenAt;
		subtitle = formatLastSeen(seenDate);
	}

	return (
		<section className={`flex-1 flex flex-col bg-slate-950/50 h-full min-w-0 ${className}`}>
			<header className='flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 border-b border-slate-700/80 bg-slate-900/80'>
				<div className='flex items-center gap-2.5 min-w-0'>
					<button
						type='button'
						aria-label='Back to conversations'
						onClick={() => setSelectedConversationId(null)}
						className='btn btn-ghost btn-sm btn-circle md:hidden text-slate-300'
					>
						<IoArrowBack className='w-5 h-5' aria-hidden='true' />
					</button>

					<Avatar
						src={avatarSrc}
						name={title}
						isOnline={isOnline}
						isGroup={selectedConversation.isGroup}
						sizeClass='w-10 h-10'
					/>

					<div className='min-w-0'>
						<h2 className='text-sm sm:text-base font-semibold text-slate-100 truncate'>
							{title}
						</h2>
						<p
							className={`text-xs truncate ${
								typingNames.length > 0 || isOnline ? "text-emerald-400" : "text-slate-400"
							}`}
						>
							{subtitle}
						</p>
					</div>
				</div>

				<div className='flex items-center gap-1 shrink-0'>
					<button
						type='button'
						aria-label='Search messages'
						title='Search in conversation'
						onClick={() => setShowSearch((prev) => !prev)}
						className={`btn btn-ghost btn-sm btn-circle ${
							showSearch ? "text-sky-400 bg-slate-800" : "text-slate-300"
						}`}
					>
						<IoSearchSharp className='w-5 h-5' aria-hidden='true' />
					</button>

					{selectedConversation.isGroup && (
						<button
							type='button'
							aria-label='Group details and members'
							title='Group settings'
							onClick={() => setShowGroupDetails(true)}
							className='btn btn-ghost btn-sm btn-circle text-slate-300 hover:text-sky-400'
						>
							<IoInformationCircleOutline className='w-5 h-5' aria-hidden='true' />
						</button>
					)}
				</div>
			</header>

			{showSearch && (
				<MessageSearchBar
					conversationId={selectedConversation._id}
					onClose={() => setShowSearch(false)}
					onJumpToMessage={(msgId) => setHighlightedMessageId(msgId)}
				/>
			)}

			<Messages
				conversation={selectedConversation}
				highlightedMessageId={highlightedMessageId}
			/>

			<MessageInput conversationId={selectedConversation._id} />

			<GroupDetailsModal
				isOpen={showGroupDetails}
				onClose={() => setShowGroupDetails(false)}
				conversation={selectedConversation}
			/>
		</section>
	);
};

export default MessageContainer;
