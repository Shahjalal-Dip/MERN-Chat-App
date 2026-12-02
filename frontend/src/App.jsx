import { Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Home from "./pages/home/Home";
import Login from "./pages/login/Login";
import SignUp from "./pages/signup/SignUp";
import { useAuthContext } from "./hooks/useAuthContext";
import ErrorBoundary from "./components/ErrorBoundary";

function App() {
	const { authUser, checkingAuth } = useAuthContext();

	if (checkingAuth) {
		return (
			<div className='min-h-screen flex items-center justify-center p-4'>
				<div className='flex flex-col items-center gap-3 rounded-2xl bg-slate-900/80 border border-slate-700/70 px-8 py-6 text-slate-200 backdrop-blur-md shadow-xl'>
					<span className='loading loading-spinner loading-md text-sky-400' />
					<p className='text-sm font-medium'>Restoring your session…</p>
				</div>
			</div>
		);
	}

	return (
		<ErrorBoundary>
			<div className='min-h-screen h-[100dvh] w-full flex items-center justify-center sm:p-4'>
				<Routes>
					<Route path='/' element={authUser ? <Home /> : <Navigate to='/login' replace />} />
					<Route path='/login' element={authUser ? <Navigate to='/' replace /> : <Login />} />
					<Route path='/signup' element={authUser ? <Navigate to='/' replace /> : <SignUp />} />
					<Route path='*' element={<Navigate to={authUser ? "/" : "/login"} replace />} />
				</Routes>
				<Toaster position='top-right' />
			</div>
		</ErrorBoundary>
	);
}

export default App;
