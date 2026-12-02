import { useEffect, useState } from "react";
import { IoClose, IoSearchSharp } from "react-icons/io5";
import { apiRequest } from "../../lib/api";
import { extractTime, formatDateDivider } from "../../utils/extractTime";

const MessageSearchBar = ({ conversationId, onClose, onJumpToMessage }) => {
	const [query, setQuery] = useState("");
	const [results, setResults] = useState([]);
	const [loading, setLoading] = useState(false);

	useEffect(() => {
		const trimmed = query.trim();
		if (!trimmed) {
			setResults([]);
			return undefined;
		}

		const controller = new AbortController();
		const timer = setTimeout(async () => {
			setLoading(true);
			try {
				const data = await apiRequest(
					`/api/messages/search?conversationId=${encodeURIComponent(
						conversationId
					)}&q=${encodeURIComponent(trimmed)}&limit=20`,
					{ signal: controller.signal }
				);
				setResults(data);
			} catch (error) {
				if (error.name !== "AbortError") {
					setResults([]);
				}
			} finally {
				if (!controller.signal.aborted) {
					setLoading(false);
				}
			}
		}, 250);

		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	}, [query, conversationId]);

	return (
		<div className='border-b border-slate-700/80 bg-slate-900/95 px-4 py-2.5'>
			<div className='flex items-center gap-2'>
				<div className='relative flex-1'>
					<IoSearchSharp
						className='w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2'
						aria-hidden='true'
					/>
					<input
						type='search'
						autoFocus
						aria-label='Search messages in this chat'
						placeholder='Search messages in this conversation…'
						className='input input-sm input-bordered w-full pl-9 bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-400'
						value={query}
						onChange={(e) => setQuery(e.target.value)}
					/>
				</div>
				<button
					type='button'
					aria-label='Close message search'
					onClick={onClose}
					className='btn btn-ghost btn-sm btn-circle text-slate-400 hover:text-white'
				>
					<IoClose className='w-5 h-5' aria-hidden='true' />
				</button>
			</div>

			{query.trim() && (
				<div className='mt-2 max-h-48 overflow-y-auto space-y-1'>
					{loading ? (
						<div className='flex justify-center py-3'>
							<span className='loading loading-spinner loading-xs text-sky-400' />
						</div>
					) : results.length === 0 ? (
						<p className='text-xs text-slate-400 py-2 text-center'>No matching messages found.</p>
					) : (
						results.map((item) => (
							<button
								key={item._id}
								type='button'
								onClick={() => onJumpToMessage(item._id)}
								className='w-full text-left px-3 py-2 rounded-lg bg-slate-800/70 hover:bg-slate-800 transition-colors'
							>
								<div className='flex items-center justify-between text-[11px] text-slate-400 mb-0.5'>
									<span className='font-medium text-sky-300'>
										{item.senderId?.fullName || "Unknown"}
									</span>
									<span>
										{formatDateDivider(item.createdAt)} · {extractTime(item.createdAt)}
									</span>
								</div>
								<p className='text-xs text-slate-200 truncate'>{item.message}</p>
							</button>
						))
					)}
				</div>
			)}
		</div>
	);
};

export default MessageSearchBar;
