import MessageContainer from "../../components/messages/MessageContainer";
import Sidebar from "../../components/sidebar/Sidebar";
import useSocketEvents from "../../hooks/useSocketEvents";
import useChatStore from "../../zustand/useChatStore";

const Home = () => {
	useSocketEvents();
	const selectedConversationId = useChatStore((state) => state.selectedConversationId);

	return (
		<main className='flex w-full max-w-6xl h-full sm:h-[88dvh] sm:rounded-2xl overflow-hidden bg-slate-900/80 border border-slate-700/80 backdrop-blur-md shadow-2xl'>
			<Sidebar
				className={`w-full md:w-80 lg:w-96 shrink-0 ${
					selectedConversationId ? "hidden md:flex" : "flex"
				}`}
			/>
			<MessageContainer
				className={`${selectedConversationId ? "flex" : "hidden md:flex"}`}
			/>
		</main>
	);
};

export default Home;
