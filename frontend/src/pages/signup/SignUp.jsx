import { useState } from "react";
import { Link } from "react-router-dom";
import GenderCheckbox from "./GenderCheckbox";
import useSignup from "../../hooks/useSignup";

const SignUp = () => {
	const [inputs, setInputs] = useState({
		fullName: "",
		username: "",
		password: "",
		confirmPassword: "",
		gender: "",
	});

	const { loading, signup } = useSignup();

	const handleGenderChange = (gender) => {
		setInputs((prev) => ({ ...prev, gender }));
	};

	const handleSubmit = async (e) => {
		e.preventDefault();
		await signup(inputs);
	};

	return (
		<div className='flex flex-col items-center justify-center w-full max-w-md mx-auto p-4'>
			<div className='w-full p-6 sm:p-8 rounded-2xl shadow-2xl bg-slate-900/85 border border-slate-700/80 backdrop-blur-md'>
				<h1 className='text-3xl font-bold text-center text-slate-100 mb-1'>
					Create Account
				</h1>
				<p className='text-sm text-center text-slate-300 mb-5'>
					Join <span className='text-sky-400 font-semibold'>ChatApp</span>
				</p>

				<form onSubmit={handleSubmit} className='space-y-3'>
					<div>
						<label htmlFor='signup-fullname' className='label py-1'>
							<span className='text-sm font-medium text-slate-200'>Full Name</span>
						</label>
						<input
							id='signup-fullname'
							type='text'
							autoComplete='name'
							placeholder='John Doe'
							className='w-full input input-bordered bg-slate-800/90 border-slate-600 text-slate-100 placeholder:text-slate-400 h-10'
							value={inputs.fullName}
							onChange={(e) => setInputs((prev) => ({ ...prev, fullName: e.target.value }))}
						/>
					</div>

					<div>
						<label htmlFor='signup-username' className='label py-1'>
							<span className='text-sm font-medium text-slate-200'>Username</span>
						</label>
						<input
							id='signup-username'
							type='text'
							autoComplete='username'
							placeholder='johndoe'
							className='w-full input input-bordered bg-slate-800/90 border-slate-600 text-slate-100 placeholder:text-slate-400 h-10'
							value={inputs.username}
							onChange={(e) => setInputs((prev) => ({ ...prev, username: e.target.value }))}
						/>
					</div>

					<div>
						<label htmlFor='signup-password' className='label py-1'>
							<span className='text-sm font-medium text-slate-200'>Password</span>
						</label>
						<input
							id='signup-password'
							type='password'
							autoComplete='new-password'
							placeholder='At least 6 characters'
							className='w-full input input-bordered bg-slate-800/90 border-slate-600 text-slate-100 placeholder:text-slate-400 h-10'
							value={inputs.password}
							onChange={(e) => setInputs((prev) => ({ ...prev, password: e.target.value }))}
						/>
					</div>

					<div>
						<label htmlFor='signup-confirm-password' className='label py-1'>
							<span className='text-sm font-medium text-slate-200'>Confirm Password</span>
						</label>
						<input
							id='signup-confirm-password'
							type='password'
							autoComplete='new-password'
							placeholder='Confirm password'
							className='w-full input input-bordered bg-slate-800/90 border-slate-600 text-slate-100 placeholder:text-slate-400 h-10'
							value={inputs.confirmPassword}
							onChange={(e) =>
								setInputs((prev) => ({ ...prev, confirmPassword: e.target.value }))
							}
						/>
					</div>

					<GenderCheckbox
						onCheckboxChange={handleGenderChange}
						selectedGender={inputs.gender}
					/>

					<div className='pt-1'>
						<Link to='/login' className='text-sm text-sky-400 hover:text-sky-300 hover:underline'>
							Already have an account? Login
						</Link>
					</div>

					<button
						type='submit'
						className='btn btn-info w-full text-slate-950 font-semibold'
						disabled={loading}
					>
						{loading ? <span className='loading loading-spinner loading-sm' /> : "Sign Up"}
					</button>
				</form>
			</div>
		</div>
	);
};

export default SignUp;
