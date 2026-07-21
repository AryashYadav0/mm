const PageLoader = ({ label = "Loading..." }) => {
	return (
		<div className="min-h-screen bg-gray-50 flex items-center justify-center">
			<div className="text-center">
				<div className="w-8 h-8 border-2 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto" />
				<p className="mt-3 text-sm text-gray-500">{label}</p>
			</div>
		</div>
	);
};

export { PageLoader };
