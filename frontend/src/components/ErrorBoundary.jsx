import React from "react";

class ErrorBoundary extends React.Component {
	constructor(props) {
		super(props);
		this.state = { hasError: false, errorMessage: "" };
	}

	static getDerivedStateFromError(error) {
		return {
			hasError: true,
			errorMessage: error?.message || "Something went wrong",
		};
	}

	render() {
		if (this.state.hasError) {
			return (
				<div className='min-h-screen flex items-center justify-center p-4'>
					<div className='max-w-md w-full rounded-2xl bg-slate-900/90 border border-slate-700 p-6 text-center text-slate-100 shadow-2xl'>
						<h1 className='text-xl font-semibold mb-2'>Unexpected Error</h1>
						<p className='text-sm text-slate-300 mb-4'>{this.state.errorMessage}</p>
						<button
							type='button'
							className='btn btn-primary btn-sm'
							onClick={() => window.location.reload()}
						>
							Reload App
						</button>
					</div>
				</div>
			);
		}

		return this.props.children;
	}
}

export default ErrorBoundary;
