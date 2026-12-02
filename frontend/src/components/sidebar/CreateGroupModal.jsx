import { useEffect, useState } from "react";
import { IoClose } from "react-icons/io5";
import Avatar from "../common/Avatar";
import useConversationActions from "../../hooks/useConversationActions";

const CreateGroupModal = ({ isOpen, onClose, users }) => {
	const [groupName, setGroupName] = useState("");
	const [selectedIds, setSelectedIds] = useState([]);
	const { createGroup, submitting } = useConversationActions();

	useEffect(() => {
		if (!isOpen) return undefined;
		const onKeyDown = (e) => {
			if (e.key === "Escape") onClose();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [isOpen, onClose]);

	if (!isOpen) return null;

	const toggleMember = (userId) => {
		setSelectedIds((prev) =>
			prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
		);
	};

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (!groupName.trim() || selectedIds.length === 0) return;
		const created = await createGroup({
			groupName: groupName.trim(),
			participantIds: selectedIds,
		});
		if (created) {
			setGroupName("");
			setSelectedIds([]);
			onClose();
		}
	};

	return (
		<div
			className='fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm'
			role='dialog'
			aria-modal='true'
			aria-labelledby='create-group-title'
		>
			<div className='w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-5 shadow-2xl text-slate-100'>
				<div className='flex items-center justify-between mb-4'>
					<h2 id='create-group-title' className='text-lg font-semibold'>
						New Group Chat
					</h2>
					<button
						type='button'
						aria-label='Close modal'
						onClick={onClose}
						className='btn btn-ghost btn-sm btn-circle text-slate-400 hover:text-white'
					>
						<IoClose className='w-5 h-5' aria-hidden='true' />
					</button>
				</div>

				<form onSubmit={handleSubmit} className='space-y-4'>
					<div>
						<label htmlFor='group-name-input' className='block text-xs font-medium text-slate-300 mb-1'>
							Group Name
						</label>
						<input
							id='group-name-input'
							type='text'
							placeholder='e.g. Weekend Builders'
							className='input input-bordered w-full bg-slate-800 border-slate-700 text-slate-100'
							value={groupName}
							onChange={(e) => setGroupName(e.target.value)}
							maxLength={80}
							required
						/>
					</div>

					<div>
						<p className='text-xs font-medium text-slate-300 mb-2'>
							Select Members ({selectedIds.length} selected)
						</p>
						<div className='max-h-56 overflow-y-auto space-y-1 pr-1 border border-slate-800 rounded-xl p-2 bg-slate-950/50'>
							{users.length === 0 ? (
								<p className='text-xs text-slate-400 text-center py-4'>
									No other users found.
								</p>
							) : (
								users.map((user) => {
									const checked = selectedIds.includes(user._id);
									return (
										<label
											key={user._id}
											className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${
												checked ? "bg-sky-600/20" : "hover:bg-slate-800/60"
											}`}
										>
											<input
												type='checkbox'
												className='checkbox checkbox-info checkbox-sm'
												checked={checked}
												onChange={() => toggleMember(user._id)}
											/>
											<Avatar
												src={user.profilePicture}
												name={user.fullName}
												sizeClass='w-8 h-8'
											/>
											<div className='min-w-0 flex-1'>
												<p className='text-sm font-medium truncate'>{user.fullName}</p>
												<p className='text-xs text-slate-400 truncate'>@{user.username}</p>
											</div>
										</label>
									);
								})
							)}
						</div>
					</div>

					<div className='flex justify-end gap-2 pt-2'>
						<button type='button' onClick={onClose} className='btn btn-ghost btn-sm'>
							Cancel
						</button>
						<button
							type='submit'
							disabled={submitting || !groupName.trim() || selectedIds.length === 0}
							className='btn btn-info btn-sm text-slate-950 font-semibold'
						>
							{submitting ? <span className='loading loading-spinner loading-xs' /> : "Create Group"}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
};

export default CreateGroupModal;
