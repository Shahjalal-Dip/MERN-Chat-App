import { useEffect, useState } from "react";
import { IoClose, IoPersonAdd, IoTrash } from "react-icons/io5";
import { useAuthContext } from "../../hooks/useAuthContext";
import { useSocketContext } from "../../hooks/useSocketContext";
import useChatStore from "../../zustand/useChatStore";
import useConversationActions from "../../hooks/useConversationActions";
import Avatar from "../common/Avatar";

const GroupDetailsModal = ({ isOpen, onClose, conversation }) => {
	const { authUser } = useAuthContext();
	const { onlineUsers } = useSocketContext();
	const users = useChatStore((state) => state.users);
	const { updateGroup, leaveGroup, submitting } = useConversationActions();

	const [groupName, setGroupName] = useState(conversation?.groupName || "");
	const [selectedAddIds, setSelectedAddIds] = useState([]);

	useEffect(() => {
		setGroupName(conversation?.groupName || "");
	}, [conversation?.groupName]);

	useEffect(() => {
		if (!isOpen) return undefined;
		const onKeyDown = (e) => {
			if (e.key === "Escape") onClose();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [isOpen, onClose]);

	if (!isOpen || !conversation?.isGroup) return null;

	const isAdmin = (conversation.admins || []).includes(authUser._id);
	const participantIds = new Set(conversation.participants.map((p) => p._id));
	const addableUsers = users.filter((u) => !participantIds.has(u._id));

	const handleRename = async (e) => {
		e.preventDefault();
		if (!groupName.trim() || groupName.trim() === conversation.groupName) return;
		await updateGroup(conversation._id, { groupName: groupName.trim() });
	};

	const handleAddMembers = async () => {
		if (selectedAddIds.length === 0) return;
		const updated = await updateGroup(conversation._id, { addParticipantIds: selectedAddIds });
		if (updated) setSelectedAddIds([]);
	};

	const handleRemoveMember = async (memberId) => {
		await updateGroup(conversation._id, { removeParticipantId: memberId });
	};

	const handleLeave = async () => {
		const left = await leaveGroup(conversation._id);
		if (left) onClose();
	};

	return (
		<div
			className='fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm'
			role='dialog'
			aria-modal='true'
			aria-labelledby='group-details-title'
		>
			<div className='w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-5 shadow-2xl text-slate-100 max-h-[90dvh] flex flex-col'>
				<div className='flex items-center justify-between mb-4'>
					<h2 id='group-details-title' className='text-lg font-semibold'>
						Group Settings
					</h2>
					<button
						type='button'
						aria-label='Close group settings'
						onClick={onClose}
						className='btn btn-ghost btn-sm btn-circle text-slate-400 hover:text-white'
					>
						<IoClose className='w-5 h-5' aria-hidden='true' />
					</button>
				</div>

				<div className='space-y-4 overflow-y-auto pr-1'>
					{isAdmin && (
						<form onSubmit={handleRename} className='flex gap-2'>
							<input
								type='text'
								aria-label='Group name'
								className='input input-sm input-bordered flex-1 bg-slate-800 border-slate-700 text-slate-100'
								value={groupName}
								onChange={(e) => setGroupName(e.target.value)}
								maxLength={80}
							/>
							<button
								type='submit'
								disabled={submitting || !groupName.trim() || groupName.trim() === conversation.groupName}
								className='btn btn-info btn-sm text-slate-950 font-semibold'
							>
								Rename
							</button>
						</form>
					)}

					<div>
						<h3 className='text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2'>
							Members ({conversation.participants.length})
						</h3>
						<div className='space-y-1.5'>
							{conversation.participants.map((member) => {
								const memberIsAdmin = (conversation.admins || []).includes(member._id);
								const isMe = member._id === authUser._id;
								const isOnline = onlineUsers.includes(member._id);
								return (
									<div
										key={member._id}
										className='flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-slate-800/60'
									>
										<div className='flex items-center gap-2.5 min-w-0'>
											<Avatar
												src={member.profilePicture}
												name={member.fullName}
												isOnline={isOnline}
												sizeClass='w-9 h-9'
											/>
											<div className='min-w-0'>
												<p className='text-sm font-medium truncate flex items-center gap-1.5'>
													{member.fullName} {isMe && "(You)"}
													{memberIsAdmin && (
														<span className='badge badge-xs badge-info text-slate-950 font-semibold'>
															Admin
														</span>
													)}
												</p>
												<p className='text-xs text-slate-400 truncate'>@{member.username}</p>
											</div>
										</div>

										{isAdmin && !isMe && (
											<button
												type='button'
												aria-label={`Remove ${member.fullName}`}
												disabled={submitting}
												onClick={() => handleRemoveMember(member._id)}
												className='btn btn-ghost btn-xs btn-circle text-slate-400 hover:text-rose-400'
											>
												<IoTrash className='w-4 h-4' aria-hidden='true' />
											</button>
										)}
									</div>
								);
							})}
						</div>
					</div>

					{isAdmin && addableUsers.length > 0 && (
						<div>
							<h3 className='text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2'>
								Add Members
							</h3>
							<div className='max-h-36 overflow-y-auto space-y-1 border border-slate-800 rounded-xl p-2 bg-slate-950/50'>
								{addableUsers.map((user) => {
									const checked = selectedAddIds.includes(user._id);
									return (
										<label
											key={user._id}
											className='flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-slate-800/60 cursor-pointer'
										>
											<input
												type='checkbox'
												className='checkbox checkbox-info checkbox-xs'
												checked={checked}
												onChange={() =>
													setSelectedAddIds((prev) =>
														prev.includes(user._id)
															? prev.filter((id) => id !== user._id)
															: [...prev, user._id]
													)
												}
											/>
											<span className='text-sm truncate'>{user.fullName}</span>
										</label>
									);
								})}
							</div>
							{selectedAddIds.length > 0 && (
								<button
									type='button'
									onClick={handleAddMembers}
									disabled={submitting}
									className='btn btn-info btn-sm w-full mt-2 text-slate-950 font-semibold'
								>
									<IoPersonAdd className='w-4 h-4' aria-hidden='true' />
									Add {selectedAddIds.length} Member(s)
								</button>
							)}
						</div>
					)}
				</div>

				<div className='pt-4 mt-4 border-t border-slate-800 flex justify-between'>
					<button
						type='button'
						onClick={handleLeave}
						disabled={submitting}
						className='btn btn-error btn-outline btn-sm'
					>
						Leave Group
					</button>
					<button type='button' onClick={onClose} className='btn btn-ghost btn-sm'>
						Done
					</button>
				</div>
			</div>
		</div>
	);
};

export default GroupDetailsModal;
