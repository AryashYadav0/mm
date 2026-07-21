import { cn } from "../../utils/cn";

const TabNavigation = ({
	tabs,
	activeTab,
	onChange,
	className,
	activeClassName,
	inactiveClassName,
	hideLabelOnMobile = true,
}) => {
	const activeClasses = activeClassName || "bg-teal-600 text-white shadow-md";
	const inactiveClasses =
		inactiveClassName || "text-gray-500 hover:text-gray-700 hover:bg-gray-50";

	return (
		<div
			className={cn(
				"bg-white rounded-2xl shadow-sm border border-gray-100 p-2 flex gap-1 overflow-x-auto",
				className,
			)}
		>
			{tabs.map((tab) => {
				const Icon = tab.icon;
				const isActive = activeTab === tab.id;

				return (
					<button
						key={tab.id}
						onClick={() => onChange(tab.id)}
						className={cn(
							"flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap",
							isActive ? activeClasses : inactiveClasses,
						)}
					>
						{Icon ? <Icon className="w-4 h-4" /> : null}
						<span
							className={cn(hideLabelOnMobile ? "hidden sm:inline" : "inline")}
						>
							{tab.label}
						</span>
						{typeof tab.badge === "number" && tab.badge > 0 ? (
							<span
								className={cn(
									"w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center",
									isActive
										? "bg-white/30 text-white"
										: "bg-amber-100 text-amber-700",
								)}
							>
								{tab.badge}
							</span>
						) : null}
					</button>
				);
			})}
		</div>
	);
};

export { TabNavigation };
