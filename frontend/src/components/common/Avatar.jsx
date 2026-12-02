import { useState } from "react";
import { HiUserGroup } from "react-icons/hi2";

const getInitials = (name = "") => {
	const parts = name.trim().split(/\s+/).filter(Boolean);
	if (parts.length === 0) return "?";
	if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
	return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const Avatar = ({
	src,
	name = "",
	isOnline = false,
	isGroup = false,
	sizeClass = "w-11 h-11",
}) => {
	const [imgError, setImgError] = useState(false);

	return (
		<div className='relative inline-flex shrink-0'>
			<div
				className={`${sizeClass} rounded-full overflow-hidden flex items-center justify-center bg-gradient-to-br from-sky-500 to-indigo-600 text-white font-semibold text-sm select-none ring-1 ring-white/15`}
			>
				{isGroup && !src ? (
					<HiUserGroup className='w-5 h-5' aria-hidden='true' />
				) : src && !imgError ? (
					<img
						src={src}
						alt={`${name || "User"} avatar`}
						className='w-full h-full object-cover'
						onError={() => setImgError(true)}
					/>
				) : (
					<span aria-hidden='true'>{getInitials(name)}</span>
				)}
			</div>
			{!isGroup && isOnline && (
				<span
					className='absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-slate-900'
					title='Online'
					aria-label='Online'
				/>
			)}
		</div>
	);
};

export default Avatar;
