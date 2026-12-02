import { useEffect, useRef, useState } from "react";
import { BsEmojiSmile, BsPaperclip, BsSend } from "react-icons/bs";
import { IoClose } from "react-icons/io5";
import toast from "react-hot-toast";
import useSendMessage from "../../hooks/useSendMessage";
import { useSocketContext } from "../../hooks/useSocketContext";
import { formatFileSize } from "../../utils/extractTime";

const QUICK_EMOJIS = ["😀", "😂", "😍", "🥳", "👍", "🙏", "🔥", "🎉", "❤️", "😎", "🤔", "👏"];

const MessageInput = ({ conversationId }) => {
	const [message, setMessage] = useState("");
	const [files, setFiles] = useState([]);
	const [showEmojis, setShowEmojis] = useState(false);

	const { loading, sendMessage } = useSendMessage();
	const { socket } = useSocketContext();

	const fileInputRef = useRef(null);
	const textareaRef = useRef(null);
	const typingTimeoutRef = useRef(null);
	const isTypingRef = useRef(false);

	const emitStopTyping = () => {
		if (isTypingRef.current && socket && conversationId) {
			socket.emit("stopTyping", { conversationId });
			isTypingRef.current = false;
		}
		if (typingTimeoutRef.current) {
			clearTimeout(typingTimeoutRef.current);
			typingTimeoutRef.current = null;
		}
	};

	useEffect(() => {
		return () => {
			if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
		};
	}, [conversationId]);

	const handleTextChange = (e) => {
		const val = e.target.value;
		setMessage(val);

		const el = textareaRef.current;
		if (el) {
			el.style.height = "auto";
			el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
		}

		if (socket && conversationId) {
			if (val.trim()) {
				if (!isTypingRef.current) {
					socket.emit("typing", { conversationId });
					isTypingRef.current = true;
				}
				if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
				typingTimeoutRef.current = setTimeout(() => {
					socket.emit("stopTyping", { conversationId });
					isTypingRef.current = false;
				}, 2000);
			} else {
				emitStopTyping();
			}
		}
	};

	const handleFileChange = (e) => {
		const picked = Array.from(e.target.files || []);
		if (picked.length === 0) return;

		const combined = [...files, ...picked];
		if (combined.length > 4) {
			toast.error("You can attach up to 4 files per message.");
		}
		setFiles(combined.slice(0, 4));
		e.target.value = "";
	};

	const removeFile = (index) => {
		setFiles((prev) => prev.filter((_, idx) => idx !== index));
	};

	const submitMessage = async () => {
		if (!message.trim() && files.length === 0) return;
		emitStopTyping();

		const textToSend = message;
		const filesToSend = files;
		setMessage("");
		setFiles([]);
		setShowEmojis(false);
		if (textareaRef.current) {
			textareaRef.current.style.height = "auto";
		}

		await sendMessage({ text: textToSend, files: filesToSend });
	};

	const handleSubmit = async (e) => {
		e.preventDefault();
		await submitMessage();
	};

	const handleKeyDown = (e) => {
		if (e.key === "Enter" && !e.shiftKey) {
			e.preventDefault();
			submitMessage();
		}
	};

	const insertEmoji = (emoji) => {
		setMessage((prev) => `${prev}${emoji}`);
		textareaRef.current?.focus();
	};

	return (
		<form
			onSubmit={handleSubmit}
			className='border-t border-slate-700/80 bg-slate-900/70 px-3 sm:px-4 py-3'
		>
			{files.length > 0 && (
				<div className='flex flex-wrap gap-2 mb-2.5'>
					{files.map((file, idx) => (
						<div
							key={`${file.name}-${idx}`}
							className='flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-200'
						>
							<span className='truncate max-w-[140px] font-medium'>{file.name}</span>
							<span className='text-slate-400'>{formatFileSize(file.size)}</span>
							<button
								type='button'
								aria-label={`Remove ${file.name}`}
								onClick={() => removeFile(idx)}
								className='text-slate-400 hover:text-rose-400'
							>
								<IoClose className='w-4 h-4' aria-hidden='true' />
							</button>
						</div>
					))}
				</div>
			)}

			<div className='relative flex items-end gap-2'>
				{showEmojis && (
					<div className='absolute bottom-14 left-0 z-20 flex flex-wrap gap-1.5 max-w-[260px] p-2.5 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl'>
						{QUICK_EMOJIS.map((emoji) => (
							<button
								key={emoji}
								type='button'
								onClick={() => insertEmoji(emoji)}
								className='text-lg hover:scale-125 transition-transform p-0.5'
								aria-label={`Insert ${emoji}`}
							>
								{emoji}
							</button>
						))}
					</div>
				)}

				<input
					ref={fileInputRef}
					type='file'
					multiple
					accept='image/*,.pdf,.txt,.doc,.docx,.zip'
					className='hidden'
					onChange={handleFileChange}
					aria-label='Attach files'
				/>

				<button
					type='button'
					aria-label='Attach image or file'
					title='Attach image or file'
					onClick={() => fileInputRef.current?.click()}
					className='btn btn-ghost btn-sm btn-circle text-slate-300 hover:text-sky-400 shrink-0 mb-0.5'
				>
					<BsPaperclip className='w-5 h-5' aria-hidden='true' />
				</button>

				<button
					type='button'
					aria-label='Insert emoji'
					title='Emoji'
					onClick={() => setShowEmojis((prev) => !prev)}
					className='btn btn-ghost btn-sm btn-circle text-slate-300 hover:text-sky-400 shrink-0 mb-0.5'
				>
					<BsEmojiSmile className='w-4 h-4' aria-hidden='true' />
				</button>

				<textarea
					ref={textareaRef}
					rows={1}
					aria-label='Message input'
					placeholder='Type a message… (Enter to send, Shift+Enter for newline)'
					className='flex-1 resize-none rounded-xl border border-slate-700 bg-slate-800/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none max-h-[120px]'
					value={message}
					onChange={handleTextChange}
					onKeyDown={handleKeyDown}
				/>

				<button
					type='submit'
					aria-label='Send message'
					disabled={loading || (!message.trim() && files.length === 0)}
					className='btn btn-info btn-sm btn-circle text-slate-950 shrink-0 mb-0.5'
				>
					{loading ? (
						<span className='loading loading-spinner loading-xs' />
					) : (
						<BsSend className='w-4 h-4' aria-hidden='true' />
					)}
				</button>
			</div>
		</form>
	);
};

export default MessageInput;
