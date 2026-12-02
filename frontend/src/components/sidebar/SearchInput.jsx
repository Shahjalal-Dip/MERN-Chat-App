import { IoClose, IoSearchSharp } from "react-icons/io5";

const SearchInput = ({ value, onChange }) => {
	return (
		<div className='relative flex items-center'>
			<IoSearchSharp
				className='w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none'
				aria-hidden='true'
			/>
			<input
				type='search'
				aria-label='Search chats and people'
				placeholder='Search chats or people…'
				className='w-full input input-sm input-bordered rounded-full pl-9 pr-8 bg-slate-800/90 border-slate-700 text-slate-100 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none'
				value={value}
				onChange={(e) => onChange(e.target.value)}
			/>
			{value && (
				<button
					type='button'
					aria-label='Clear search'
					onClick={() => onChange("")}
					className='absolute right-2.5 text-slate-400 hover:text-slate-200 p-0.5'
				>
					<IoClose className='w-4 h-4' aria-hidden='true' />
				</button>
			)}
		</div>
	);
};

export default SearchInput;
