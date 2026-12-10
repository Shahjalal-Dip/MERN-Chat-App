import { useMemo, useState } from "react";
import { BsCheck, BsCheckAll, BsFileEarmarkArrowDown, BsPencil, BsTrash } from "react-icons/bs";
import { MdAddReaction } from "react-icons/md";
import { useAuthContext } from "../../hooks/useAuthContext";
import useMessageActions from "../../hooks/useMessageActions";
import { resolveAssetUrl } from "../../lib/api";
import { extractTime, formatFileSize } from "../../utils/extractTime";
import Avatar from "../common/Avatar";

const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🎉"];

const Message = ({ message, isGroup, isHighlighted, onRetry }) => {
	const { authUser } = useAuthContext();
	const { editMessage, deleteMessage, toggleReaction } = useMessageActions();

	const [isEditing, setIsEditing] = useState(false);
	const [editDraft, setEditDraft] = useState(message.message || "");
	const [confirmDelete, setConfirmDelete] = useState(false);
	const [showReactionPicker, setShowReactionPicker] = useState(false);

	const sender = typeof message.senderId === "object" ? message.senderId : null;
	const senderId = sender?._id || message.senderId;
	const fromMe = senderId === authUser._id;
	const isDeleted = Boolean(message.deletedAt);

	const groupedReactions = useMemo(() => {
		const map = new Map();
		for (const r of message.reactions || []) {
			if (!map.has(r.emoji)) {
				map.set(r.emoji, { emoji: r.emoji, count: 0, reactedByMe: false });
			}
			const entry = map.get(r.emoji);
			entry.count += 1;
			if (r.userId === authUser._id) {
				entry.reactedByMe = true;
			}
		}
		return Array.from(map.values());
	}, [message.reactions, authUser._id]);

	const readCount = (message.readBy || []).filter((r) => r.userId !== authUser._id).length;
	const deliveredCount = (message.deliveredTo || []).filter((d) => d.userId !== authUser._id).length;

	const handleSaveEdit = async (e) => {
		e.preventDefault();
		const trimmed = editDraft.trim();
		if (!trimmed || trimmed === message.message) {
			setIsEditing(false);
			return;
		}
		const ok = await editMessage(message._id, trimmed);
		if (ok) setIsEditing(false);
	};

	const handleDelete = async () => {
		await deleteMessage(message._id);
		setConfirmDelete(false);
	};

	const handleToggleReaction = async (emoji) => {
		setShowReactionPicker(false);
		await toggleReaction(message._id, emoji);
	};

	return (
		<div
			id={`msg-${message._id}`}
			className={`group flex gap-2.5 px-1 py-1 rounded-xl transition-colors ${
				fromMe ? "flex-row-reverse" : "flex-row"
			} ${isHighlighted ? "bg-sky-500/20 ring-1 ring-sky-400/60" : ""}`}
		>
			<div className='self-end mb-4'>
				<Avatar
					src={sender?.profilePicture}
					name={sender?.fullName || "User"}
					sizeClass='w-8 h-8'
				/>
			</div>

			<div className={`flex flex-col max-w-[78%] sm:max-w-[70%] ${fromMe ? "items-end" : "items-start"}`}>
				{!fromMe && isGroup && sender?.fullName && (
					<span className='text-[11px] font-medium text-sky-300 px-1 mb-0.5'>
						{sender.fullName}
					</span>
				)}

				<div className={`flex items-center gap-1.5 ${fromMe ? "flex-row-reverse" : "flex-row"}`}>
					<div
						className={`rounded-2xl px-3.5 py-2 text-sm shadow-sm break-words ${
							isDeleted
								? "bg-slate-800/70 border border-slate-700/80 text-slate-400 italic"
								: fromMe
									? "bg-sky-600 text-white rounded-br-sm"
									: "bg-slate-800 text-slate-100 border border-slate-700/70 rounded-bl-sm"
						} ${message.optimistic ? "opacity-75" : ""}`}
					>
						{isDeleted ? (
							<span>This message was deleted</span>
						) : isEditing ? (
							<form onSubmit={handleSaveEdit} className='space-y-2 min-w-[200px]'>
								<textarea
									aria-label='Edit message'
									rows={2}
									className='textarea textarea-bordered textarea-xs w-full bg-slate-900 text-slate-100 border-slate-600'
									value={editDraft}
									onChange={(e) => setEditDraft(e.target.value)}
									autoFocus
								/>
								<div className='flex justify-end gap-1.5'>
									<button
										type='button'
										onClick={() => {
											setIsEditing(false);
											setEditDraft(message.message || "");
										}}
										className='btn btn-ghost btn-xs text-slate-200'
									>
										Cancel
									</button>
									<button type='submit' className='btn btn-xs bg-white text-slate-900 border-0'>
										Save
									</button>
								</div>
							</form>
						) : (
							<>
								{message.attachments?.length > 0 && (
									<div className='space-y-2 mb-1.5'>
										{message.attachments.map((att, idx) => {
											const assetUrl = resolveAssetUrl(att.url);
											return att.kind === "image" ? (
												<a
													key={`${att.url}-${idx}`}
													href={assetUrl}
													target='_blank'
													rel='noreferrer'
													className='block overflow-hidden rounded-lg border border-white/15'
												>
													<img
														src={assetUrl}
														alt={att.originalName || "Attached image"}
														className='max-h-64 w-auto object-cover'
													/>
												</a>
											) : (
												<a
													key={`${att.url}-${idx}`}
													href={assetUrl}
													download={att.originalName}
													target='_blank'
													rel='noreferrer'
													className='flex items-center gap-2.5 p-2 rounded-lg bg-black/25 hover:bg-black/35 transition-colors'
												>
													<BsFileEarmarkArrowDown className='w-5 h-5 shrink-0' aria-hidden='true' />
													<div className='min-w-0'>
														<p className='text-xs font-medium truncate max-w-[180px]'>
															{att.originalName}
														</p>
														<p className='text-[10px] opacity-75'>
															{formatFileSize(att.size)}
														</p>
													</div>
												</a>
											);
										})}
									</div>
								)}

								{message.message && (
									<p className='whitespace-pre-wrap leading-relaxed'>{message.message}</p>
								)}
							</>
						)}
					</div>

					{!isDeleted && !message.optimistic && !message.failed && !isEditing && (
						<div className='relative flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity'>
							<button
								type='button'
								aria-label='Add reaction'
								onClick={() => setShowReactionPicker((prev) => !prev)}
								className='btn btn-ghost btn-xs btn-circle text-slate-400 hover:text-sky-400'
							>
								<MdAddReaction className='w-4 h-4' aria-hidden='true' />
							</button>

							{fromMe && message.message && (
								<button
									type='button'
									aria-label='Edit message'
									onClick={() => {
										setEditDraft(message.message || "");
										setIsEditing(true);
									}}
									className='btn btn-ghost btn-xs btn-circle text-slate-400 hover:text-sky-400'
								>
									<BsPencil className='w-3.5 h-3.5' aria-hidden='true' />
								</button>
							)}

							{fromMe && !confirmDelete && (
								<button
									type='button'
									aria-label='Delete message'
									onClick={() => setConfirmDelete(true)}
									className='btn btn-ghost btn-xs btn-circle text-slate-400 hover:text-rose-400'
								>
									<BsTrash className='w-3.5 h-3.5' aria-hidden='true' />
								</button>
							)}

							{showReactionPicker && (
								<div
									className={`absolute bottom-8 z-20 flex items-center gap-1 rounded-full bg-slate-900 border border-slate-700 px-2 py-1 shadow-xl ${
										fromMe ? "right-0" : "left-0"
									}`}
								>
									{QUICK_REACTIONS.map((emoji) => (
										<button
											key={emoji}
											type='button'
											onClick={() => handleToggleReaction(emoji)}
											className='hover:scale-125 transition-transform text-base px-0.5'
											aria-label={`React with ${emoji}`}
										>
											{emoji}
										</button>
									))}
								</div>
							)}
						</div>
					)}
				</div>

				{confirmDelete && (
					<div className='flex items-center gap-2 mt-1 text-xs bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1'>
						<span className='text-slate-300'>Delete message?</span>
						<button
							type='button'
							onClick={handleDelete}
							className='text-rose-400 font-semibold hover:underline'
						>
							Delete
						</button>
						<button
							type='button'
							onClick={() => setConfirmDelete(false)}
							className='text-slate-400 hover:underline'
						>
							Cancel
						</button>
					</div>
				)}

				{groupedReactions.length > 0 && !isDeleted && (
					<div className='flex flex-wrap gap-1 mt-1 px-1'>
						{groupedReactions.map((r) => (
							<button
								key={r.emoji}
								type='button'
								onClick={() => handleToggleReaction(r.emoji)}
								className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border transition-colors ${
									r.reactedByMe
										? "bg-sky-500/25 border-sky-400/60 text-sky-200"
										: "bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700"
								}`}
							>
								<span>{r.emoji}</span>
								<span className='text-[11px] font-medium'>{r.count}</span>
							</button>
						))}
					</div>
				)}

				<div className='flex items-center gap-1.5 mt-0.5 px-1 text-[11px] text-slate-400'>
					<span>{extractTime(message.createdAt)}</span>
					{message.editedAt && !isDeleted && <span>(edited)</span>}
					{message.failed && (
						<button
							type='button'
							onClick={() => onRetry?.(message)}
							className='text-rose-400 font-medium hover:underline'
						>
							Failed · Retry
						</button>
					)}
					{fromMe && !message.failed && !isDeleted && (
						<span
							title={readCount > 0 ? "Read" : deliveredCount > 0 ? "Delivered" : "Sent"}
							aria-label={readCount > 0 ? "Read" : deliveredCount > 0 ? "Delivered" : "Sent"}
							className='inline-flex items-center'
						>
							{readCount > 0 ? (
								<BsCheckAll className='w-4 h-4 text-sky-400' aria-hidden='true' />
							) : deliveredCount > 0 ? (
								<BsCheckAll className='w-4 h-4 text-slate-400' aria-hidden='true' />
							) : (
								<BsCheck className='w-4 h-4 text-slate-400' aria-hidden='true' />
							)}
						</span>
					)}
				</div>
			</div>
		</div>
	);
};

export default Message;
