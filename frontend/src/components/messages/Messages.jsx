import { useEffect, useRef, useState } from "react";
import { IoArrowDown } from "react-icons/io5";
import useGetMessages from "../../hooks/useGetMessages";
import useSendMessage from "../../hooks/useSendMessage";
import useChatStore from "../../zustand/useChatStore";
import { formatDateDivider } from "../../utils/extractTime";
import MessageSkeleton from "../skeletons/MessageSkeleton";
import Message from "./Message";

const Messages = ({ conversation, highlightedMessageId }) => {
	const { messages, loading, loadingMore, hasMore, loadOlderMessages } = useGetMessages();
	const { sendMessage } = useSendMessage();
	const typingMap = useChatStore((state) => state.typingByConversation[conversation._id]);

	const containerRef = useRef(null);
	const bottomRef = useRef(null);
	const prevConvIdRef = useRef(null);
	const [showScrollButton, setShowScrollButton] = useState(false);

	const typingNames = typingMap ? Object.values(typingMap) : [];

	const scrollToBottom = (behavior = "smooth") => {
		bottomRef.current?.scrollIntoView({ behavior });
	};

	useEffect(() => {
		const el = containerRef.current;
		if (!el) return;

		if (prevConvIdRef.current !== conversation._id && !loading) {
			prevConvIdRef.current = conversation._id;
			bottomRef.current?.scrollIntoView({ behavior: "auto" });
			setShowScrollButton(false);
			return;
		}

		const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
		if (distanceFromBottom < 180) {
			bottomRef.current?.scrollIntoView({ behavior: "smooth" });
		}
	}, [messages.length, typingNames.length, conversation._id, loading]);

	useEffect(() => {
		if (!highlightedMessageId) return;
		const target = document.getElementById(`msg-${highlightedMessageId}`);
		target?.scrollIntoView({ behavior: "smooth", block: "center" });
	}, [highlightedMessageId]);

	const handleScroll = () => {
		const el = containerRef.current;
		if (!el) return;
		const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
		setShowScrollButton(distanceFromBottom > 240);
	};

	const handleRetry = (failedMessage) => {
		sendMessage({
			text: failedMessage.message || "",
			retryClientMessageId: failedMessage.clientMessageId,
		});
	};

	return (
		<div className='relative flex-1 overflow-hidden flex flex-col'>
			<div
				ref={containerRef}
				onScroll={handleScroll}
				className='flex-1 overflow-y-auto px-4 py-3 space-y-2'
			>
				{hasMore && !loading && (
					<div className='flex justify-center pb-2'>
						<button
							type='button'
							onClick={loadOlderMessages}
							disabled={loadingMore}
							className='btn btn-xs btn-ghost text-sky-400 hover:bg-slate-800'
						>
							{loadingMore ? (
								<span className='loading loading-spinner loading-xs' />
							) : (
								"Load older messages"
							)}
						</button>
					</div>
				)}

				{loading && (
					<div className='space-y-4'>
						{[...Array(3)].map((_, idx) => (
							<MessageSkeleton key={idx} />
						))}
					</div>
				)}

				{!loading && messages.length === 0 && (
					<div className='h-full flex items-center justify-center'>
						<p className='text-sm text-slate-400 text-center'>
							No messages yet. Say hello to start the conversation!
						</p>
					</div>
				)}

				{!loading &&
					messages.map((message, index) => {
						const prevDate = index > 0 ? formatDateDivider(messages[index - 1].createdAt) : null;
						const currDate = formatDateDivider(message.createdAt);
						const showDateDivider = currDate && currDate !== prevDate;

						return (
							<div key={message._id || message.clientMessageId}>
								{showDateDivider && (
									<div className='flex items-center justify-center my-3'>
										<span className='px-3 py-0.5 rounded-full bg-slate-800/90 border border-slate-700/80 text-[11px] font-medium text-slate-300'>
											{currDate}
										</span>
									</div>
								)}
								<Message
									message={message}
									isGroup={conversation.isGroup}
									isHighlighted={highlightedMessageId === message._id}
									onRetry={handleRetry}
								/>
							</div>
						);
					})}

				{typingNames.length > 0 && (
					<div className='flex items-center gap-2 px-2 py-1 text-xs text-sky-300'>
						<span className='loading loading-dots loading-xs' />
						<span>
							{typingNames.length === 1
								? `${typingNames[0]} is typing…`
								: `${typingNames.slice(0, 2).join(", ")} are typing…`}
						</span>
					</div>
				)}

				<div ref={bottomRef} />
			</div>

			{showScrollButton && (
				<button
					type='button'
					aria-label='Scroll to latest messages'
					onClick={() => scrollToBottom("smooth")}
					className='btn btn-circle btn-sm bg-slate-800 border border-slate-600 text-sky-400 shadow-lg absolute bottom-4 right-4 hover:bg-slate-700'
				>
					<IoArrowDown className='w-4 h-4' aria-hidden='true' />
				</button>
			)}
		</div>
	);
};

export default Messages;
