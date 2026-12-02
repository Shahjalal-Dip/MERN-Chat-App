import { useState } from "react";
import { HiUserGroup } from "react-icons/hi2";
import { IoVolumeHigh, IoVolumeMute } from "react-icons/io5";
import { useAuthContext } from "../../hooks/useAuthContext";
import { useSocketContext } from "../../hooks/useSocketContext";
import useGetConversations from "../../hooks/useGetConversations";
import useChatStore from "../../zustand/useChatStore";
import Avatar from "../common/Avatar";
import Conversations from "./Conversations";
import CreateGroupModal from "./CreateGroupModal";
import LogoutButton from "./LogoutButton";
import SearchInput from "./SearchInput";

const Sidebar = ({ className = "" }) => {
	const [searchQuery, setSearchQuery] = useState("");
	const [groupModalOpen, setGroupModalOpen] = useState(false);

	const { authUser } = useAuthContext();
	const { connectionStatus } = useSocketContext();
	const { loading, conversations, users } = useGetConversations();
	const soundEnabled = useChatStore((state) => state.soundEnabled);
	const toggleSound = useChatStore((state) => state.toggleSound);

	return (
		<aside
			className={`border-r border-slate-700/80 bg-slate-900/70 p-4 flex flex-col h-full ${className}`}
		>
			<div className='flex items-center justify-between gap-2 mb-3'>
				<div className='flex items-center gap-2.5 min-w-0'>
					<Avatar
						src={authUser.profilePicture}
						name={authUser.fullName}
						isOnline={connectionStatus === "connected"}
						sizeClass='w-9 h-9'
					/>
					<div className='min-w-0'>
						<h2 className='text-sm font-semibold text-slate-100 truncate'>
							{authUser.fullName}
						</h2>
						<p className='text-[11px] text-slate-400 truncate'>@{authUser.username}</p>
					</div>
				</div>

				<div className='flex items-center gap-1 shrink-0'>
					<button
						type='button'
						onClick={() => setGroupModalOpen(true)}
						aria-label='Create group chat'
						title='New group chat'
						className='btn btn-ghost btn-sm btn-circle text-slate-300 hover:text-sky-400 hover:bg-slate-800'
					>
						<HiUserGroup className='w-5 h-5' aria-hidden='true' />
					</button>

					<button
						type='button'
						onClick={toggleSound}
						aria-label={soundEnabled ? "Mute notification sounds" : "Enable notification sounds"}
						title={soundEnabled ? "Mute notifications" : "Unmute notifications"}
						className='btn btn-ghost btn-sm btn-circle text-slate-300 hover:text-sky-400 hover:bg-slate-800'
					>
						{soundEnabled ? (
							<IoVolumeHigh className='w-5 h-5' aria-hidden='true' />
						) : (
							<IoVolumeMute className='w-5 h-5 text-slate-500' aria-hidden='true' />
						)}
					</button>

					<LogoutButton />
				</div>
			</div>

			{connectionStatus !== "connected" && (
				<div
					role='status'
					className='mb-3 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs flex items-center gap-2'
				>
					<span className='loading loading-dots loading-xs' />
					<span>
						{connectionStatus === "connecting"
							? "Connecting to real-time server…"
							: "Offline — trying to reconnect…"}
					</span>
				</div>
			)}

			<div className='mb-3'>
				<SearchInput value={searchQuery} onChange={setSearchQuery} />
			</div>

			<Conversations
				conversations={conversations}
				users={users}
				loading={loading}
				searchQuery={searchQuery}
			/>

			<CreateGroupModal
				isOpen={groupModalOpen}
				onClose={() => setGroupModalOpen(false)}
				users={users}
			/>
		</aside>
	);
};

export default Sidebar;
