import { useAuthContext } from "../../hooks/useAuthContext";
import { useSocketContext } from "../../hooks/useSocketContext";
import useChatStore from "../../zustand/useChatStore";
import useConversationActions from "../../hooks/useConversationActions";
import Avatar from "../common/Avatar";
import Conversation from "./Conversation";

const Conversations = ({ conversations, users, loading, searchQuery }) => {
	const { authUser } = useAuthContext();
	const { onlineUsers } = useSocketContext();
	const setSelectedConversationId = useChatStore((state) => state.setSelectedConversationId);
	const { openOrCreateDM } = useConversationActions();

	const query = searchQuery.trim().toLowerCase();

	const filteredConversations = conversations.filter((conv) => {
		if (!query) return true;
		if (conv.isGroup) {
			return conv.groupName.toLowerCase().includes(query);
		}
		const other = conv.participants.find((p) => p._id !== authUser._id);
		return (
			other?.fullName?.toLowerCase().includes(query) ||
			other?.username?.toLowerCase().includes(query)
		);
	});

	const existingDMUserIds = new Set(
		conversations
			.filter((c) => !c.isGroup)
			.flatMap((c) => c.participants.map((p) => p._id))
			.filter((id) => id !== authUser._id)
	);

	const discoverUsers = users.filter((u) => {
		if (existingDMUserIds.has(u._id)) return false;
		if (!query) return true;
		return (
			u.fullName.toLowerCase().includes(query) ||
			u.username.toLowerCase().includes(query)
		);
	});

	if (loading && conversations.length === 0) {
		return (
			<div className='flex-1 flex items-center justify-center'>
				<span className='loading loading-spinner loading-md text-sky-400' />
			</div>
		);
	}

	return (
		<div className='flex-1 overflow-y-auto space-y-1 pr-1'>
			{filteredConversations.length > 0 && (
				<div className='space-y-1'>
					{filteredConversations.map((conversation) => (
						<Conversation
							key={conversation._id}
							conversation={conversation}
							onSelect={setSelectedConversationId}
						/>
					))}
				</div>
			)}

			{discoverUsers.length > 0 && (
				<div className='pt-3'>
					<p className='px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400'>
						Start a new chat
					</p>
					<div className='space-y-1'>
						{discoverUsers.map((user) => {
							const isOnline = onlineUsers.includes(user._id);
							return (
								<button
									key={user._id}
									type='button'
									onClick={() => openOrCreateDM(user._id)}
									className='w-full text-left flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-slate-800/70 transition-colors'
								>
									<Avatar
										src={user.profilePicture}
										name={user.fullName}
										isOnline={isOnline}
									/>
									<div className='min-w-0 flex-1'>
										<p className='text-sm font-medium text-slate-200 truncate'>
											{user.fullName}
										</p>
										<p className='text-xs text-slate-400 truncate'>
											@{user.username}
										</p>
									</div>
								</button>
							);
						})}
					</div>
				</div>
			)}

			{filteredConversations.length === 0 && discoverUsers.length === 0 && (
				<p className='text-center text-sm text-slate-400 py-8'>
					{query ? "No chats or people match your search." : "No users available yet."}
				</p>
			)}
		</div>
	);
};

export default Conversations;
