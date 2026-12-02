import { BiLogOut } from "react-icons/bi";
import useLogout from "../../hooks/useLogout";

const LogoutButton = () => {
	const { loading, logout } = useLogout();

	return (
		<button
			type='button'
			onClick={logout}
			disabled={loading}
			aria-label='Log out'
			title='Log out'
			className='btn btn-ghost btn-sm btn-circle text-slate-300 hover:text-rose-400 hover:bg-slate-800'
		>
			{loading ? (
				<span className='loading loading-spinner loading-xs' />
			) : (
				<BiLogOut className='w-5 h-5' aria-hidden='true' />
			)}
		</button>
	);
};

export default LogoutButton;
