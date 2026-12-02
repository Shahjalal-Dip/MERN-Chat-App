import { useState } from "react";
import { Link } from "react-router-dom";
import useLogin from "../../hooks/useLogin";

const Login = () => {
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");

	const { loading, login } = useLogin();

	const handleSubmit = async (e) => {
		e.preventDefault();
		await login(username, password);
	};

	return (
		<div className='flex flex-col items-center justify-center w-full max-w-md mx-auto p-4'>
			<div className='w-full p-6 sm:p-8 rounded-2xl shadow-2xl bg-slate-900/85 border border-slate-700/80 backdrop-blur-md'>
				<h1 className='text-3xl font-bold text-center text-slate-100 mb-1'>
					Welcome Back
				</h1>
				<p className='text-sm text-center text-slate-300 mb-6'>
					Sign in to <span className='text-sky-400 font-semibold'>ChatApp</span>
				</p>

				<form onSubmit={handleSubmit} className='space-y-4'>
					<div>
						<label htmlFor='login-username' className='label py-1'>
							<span className='text-sm font-medium text-slate-200'>Username</span>
						</label>
						<input
							id='login-username'
							type='text'
							autoComplete='username'
							placeholder='Enter username'
							className='w-full input input-bordered bg-slate-800/90 border-slate-600 text-slate-100 placeholder:text-slate-400 h-11'
							value={username}
							onChange={(e) => setUsername(e.target.value)}
						/>
					</div>

					<div>
						<label htmlFor='login-password' className='label py-1'>
							<span className='text-sm font-medium text-slate-200'>Password</span>
						</label>
						<input
							id='login-password'
							type='password'
							autoComplete='current-password'
							placeholder='Enter password'
							className='w-full input input-bordered bg-slate-800/90 border-slate-600 text-slate-100 placeholder:text-slate-400 h-11'
							value={password}
							onChange={(e) => setPassword(e.target.value)}
						/>
					</div>

					<div className='flex items-center justify-between text-sm'>
						<Link to='/signup' className='text-sky-400 hover:text-sky-300 hover:underline'>
							{"Don't"} have an account? Sign up
						</Link>
					</div>

					<button
						type='submit'
						className='btn btn-info w-full text-slate-950 font-semibold'
						disabled={loading}
					>
						{loading ? <span className='loading loading-spinner loading-sm' /> : "Login"}
					</button>
				</form>
			</div>
		</div>
	);
};

export default Login;
