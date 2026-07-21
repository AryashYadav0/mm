const DashboardHero = ({
	title,
	subtitle,
	gradientClass,
	actions = [],
	aside = null,
}) => {
	return (
		<div
			className={`bg-gradient-to-r ${gradientClass} rounded-2xl p-6 text-white relative overflow-hidden`}
		>
			<div className="absolute inset-0 opacity-10">
				<div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white" />
				<div className="absolute right-1/4 bottom-0 w-32 h-32 rounded-full bg-white" />
			</div>
			<div className="relative">
				<div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
					<div className="min-w-0">
						<h1 className="text-2xl font-bold">{title}</h1>
						<p className="mt-1 text-white/80">{subtitle}</p>
					</div>
					{aside ? <div className="lg:ml-6 flex-shrink-0">{aside}</div> : null}
				</div>
				{actions.length > 0 && (
					<div className="flex flex-wrap gap-3 mt-4">
						{actions.map((action) => {
							const Icon = action.icon;
							return (
								<button
									key={action.id || action.label}
									onClick={action.onClick}
									className="px-4 py-2 bg-white/15 hover:bg-white/25 backdrop-blur-sm rounded-xl text-sm font-medium transition-colors flex items-center gap-2"
								>
									{Icon ? <Icon className="w-4 h-4" /> : null}
									{action.label}
								</button>
							);
						})}
					</div>
				)}
			</div>
		</div>
	);
};

export { DashboardHero };
