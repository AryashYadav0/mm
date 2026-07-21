import { memo } from "react";
import { ArrowUpRight } from "lucide-react";

const CHANGE_TONE_CLASSES = {
	positive: "text-emerald-600 bg-emerald-50",
	neutral: "text-gray-500 bg-gray-100",
	negative: "text-red-600 bg-red-50",
};

const StatCard = memo(function StatCard({
	title,
	value,
	icon: Icon,
	iconGradient,
	change,
	changeTone = "neutral",
}) {
	const changeClass =
		CHANGE_TONE_CLASSES[changeTone] || CHANGE_TONE_CLASSES.neutral;

	return (
		<div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
			<div className="flex items-start justify-between gap-2">
				<div
					className={`w-10 h-10 rounded-xl bg-gradient-to-br ${iconGradient} flex items-center justify-center shadow-lg`}
				>
					<Icon className="w-5 h-5 text-white" />
				</div>

				{change ? (
					<span
						className={`inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full ${changeClass}`}
					>
						{changeTone === "positive" ? (
							<ArrowUpRight className="w-3 h-3 mr-0.5" />
						) : null}
						{change}
					</span>
				) : null}
			</div>

			<p className="text-2xl font-bold text-gray-800 mt-3">{value}</p>
			<p className="text-xs text-gray-500 mt-1">{title}</p>
		</div>
	);
});

export { StatCard };
