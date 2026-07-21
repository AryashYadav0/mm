import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
	User,
	Hash,
	Mail,
	Phone,
	MapPin,
	Calendar,
	GraduationCap,
	Award,
	BookOpen,
	Shield,
	Camera,
	Edit3,
	Clock,
	CheckCircle2,
	XCircle,
	AlertCircle,
	ChevronDown,
	ChevronUp,
	Briefcase,
	Star,
	FileText,
	Send,
	UserCheck,
} from "lucide-react";
import { useFetch } from "../../hooks/useFetch";
import { teacherApi } from "../../lib/apiClient";

const DEFAULT_TEACHER_INFO = {
	name: "Teacher",
	id: "N/A",
	email: "loading@example.com",
	phone: "N/A",
	avatar: "T",
	bio: "Loading teacher information...",
	campus: "N/A",
	majorInstrument: "N/A",
	yearsOfExperience: 0,
	specialization: "N/A",
	joinedDate: "N/A",
	degrees: [],
	minorInstruments: [],
	assignedBoards: [],
	pendingRequests: [],
};

const MAX_PROFILE_PHOTO_SIZE_BYTES = 2 * 1024 * 1024;
const PROFILE_PHOTO_EXTENSION_REGEX = /\.jpe?g$/i;
const DEFAULT_PHOTO_CROP = {
	zoom: 1,
	x: 50,
	y: 50,
};
const clampNumber = (value, min, max) =>
	Math.min(max, Math.max(min, Number(value)));

const getAssignedCoordinator = (source) => {
	const coordinator =
		source?.assignedCoordinator ||
		source?.assignedCoordinatorName ||
		source?.coordinator ||
		source?.coordinatorName ||
		source?.teacherInfo?.assignedCoordinator ||
		source?.teacherInfo?.coordinator;

	if (typeof coordinator === "string") {
		return coordinator.trim();
	}

	if (coordinator?.name) {
		return String(coordinator.name).trim();
	}

	return "";
};

const TeacherProfile = () => {
	const { data: profileData, loading, error } = useFetch(teacherApi.getProfile);
	const teacherInfo = profileData?.teacherInfo || DEFAULT_TEACHER_INFO;
	const assignedCoordinator =
		getAssignedCoordinator(profileData) ||
		getAssignedCoordinator(teacherInfo) ||
		"Not assigned";
	const [showPendingReqs, setShowPendingReqs] = useState(true);
	const [expandedSection, setExpandedSection] = useState("boards");
	const [profilePhotoPreview, setProfilePhotoPreview] = useState("");
	const [pendingPhotoSrc, setPendingPhotoSrc] = useState("");
	const [pendingPhotoName, setPendingPhotoName] = useState("");
	const [photoCrop, setPhotoCrop] = useState(DEFAULT_PHOTO_CROP);
	const [photoError, setPhotoError] = useState("");
	const [isSavingProfilePhoto, setIsSavingProfilePhoto] = useState(false);
	const fileInputRef = useRef(null);
	const cropImageRef = useRef(null);
	const cropDragRef = useRef(null);
	const boardStatusColors = {
		Active: "bg-emerald-100 text-emerald-700 border-emerald-200",
		Inactive: "bg-gray-100 text-gray-500 border-gray-200",
	};
	const requestStatusColors = {
		Pending: "bg-amber-100 text-amber-700",
		Approved: "bg-emerald-100 text-emerald-700",
		Rejected: "bg-red-100 text-red-700",
	};
	useEffect(() => {
		const savedPhoto =
			profileData?.teacherInfo?.profilePhoto || profileData?.profilePhoto || "";
		if (savedPhoto) {
			setProfilePhotoPreview(savedPhoto);
		}
	}, [profileData]);

	const openPhotoPicker = () => {
		setPhotoError("");
		fileInputRef.current?.click();
	};
	const closeCropModal = () => {
		setPendingPhotoSrc("");
		setPendingPhotoName("");
		setPhotoCrop(DEFAULT_PHOTO_CROP);
	};
	const handlePhotoFileChange = (event) => {
		const file = event.target.files?.[0];
		event.target.value = "";

		if (!file) return;

		if (
			file.type !== "image/jpeg" ||
			!PROFILE_PHOTO_EXTENSION_REGEX.test(file.name)
		) {
			setPhotoError("Please upload a JPG or JPEG image.");
			return;
		}

		if (file.size > MAX_PROFILE_PHOTO_SIZE_BYTES) {
			setPhotoError("Profile photo must be 2MB or smaller.");
			return;
		}

		const reader = new FileReader();
		reader.onload = () => {
			setPendingPhotoSrc(String(reader.result || ""));
			setPendingPhotoName(file.name);
			setPhotoCrop(DEFAULT_PHOTO_CROP);
			setPhotoError("");
		};
		reader.onerror = () => {
			setPhotoError("Unable to read this image. Please try another file.");
		};
		reader.readAsDataURL(file);
	};
	const handleCropValueChange = (field, value) => {
		setPhotoCrop((prev) => ({
			...prev,
			[field]:
				field === "zoom"
					? clampNumber(value, 1, 2.5)
					: clampNumber(value, 0, 100),
		}));
	};
	const adjustPhotoZoom = (amount) => {
		setPhotoCrop((prev) => ({
			...prev,
			zoom: clampNumber(prev.zoom + amount, 1, 2.5),
		}));
	};
	const resetPhotoCrop = () => {
		setPhotoCrop(DEFAULT_PHOTO_CROP);
	};
	const handleCropPointerDown = (event) => {
		const cropArea = event.currentTarget;
		const bounds = cropArea.getBoundingClientRect();
		cropDragRef.current = {
			startClientX: event.clientX,
			startClientY: event.clientY,
			startX: photoCrop.x,
			startY: photoCrop.y,
			width: bounds.width,
			height: bounds.height,
			zoom: photoCrop.zoom,
		};
		cropArea.setPointerCapture?.(event.pointerId);
	};
	const handleCropPointerMove = (event) => {
		const drag = cropDragRef.current;
		if (!drag) return;

		const deltaX = event.clientX - drag.startClientX;
		const deltaY = event.clientY - drag.startClientY;
		const nextX = drag.startX - (deltaX / drag.width) * (100 / drag.zoom);
		const nextY = drag.startY - (deltaY / drag.height) * (100 / drag.zoom);

		setPhotoCrop((prev) => ({
			...prev,
			x: clampNumber(nextX, 0, 100),
			y: clampNumber(nextY, 0, 100),
		}));
	};
	const endCropDrag = (event) => {
		cropDragRef.current = null;
		if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
			event.currentTarget.releasePointerCapture(event.pointerId);
		}
	};
	const applyCroppedPhoto = async () => {
		const image = cropImageRef.current;
		if (!image?.naturalWidth || !image?.naturalHeight) {
			setPhotoError("Unable to crop this image. Please try again.");
			return;
		}

		const outputSize = 512;
		const canvas = document.createElement("canvas");
		canvas.width = outputSize;
		canvas.height = outputSize;
		const context = canvas.getContext("2d");
		if (!context) {
			setPhotoError("Unable to crop this image. Please try again.");
			return;
		}

		const sourceSize =
			Math.min(image.naturalWidth, image.naturalHeight) / photoCrop.zoom;
		const sourceX = (image.naturalWidth - sourceSize) * (photoCrop.x / 100);
		const sourceY = (image.naturalHeight - sourceSize) * (photoCrop.y / 100);

		context.drawImage(
			image,
			sourceX,
			sourceY,
			sourceSize,
			sourceSize,
			0,
			0,
			outputSize,
			outputSize,
		);

		const croppedPhoto = canvas.toDataURL("image/jpeg", 0.92);

		setIsSavingProfilePhoto(true);
		try {
			const savedPhoto = await teacherApi.updateProfilePhoto(croppedPhoto);
			setProfilePhotoPreview(savedPhoto?.profilePhoto || croppedPhoto);
			setPhotoError("");
			closeCropModal();
		} catch {
			setPhotoError("Unable to save profile photo. Please try again.");
		} finally {
			setIsSavingProfilePhoto(false);
		}
	};
	const renderPhotoCropModal = () => {
		if (!pendingPhotoSrc) return null;
		if (typeof document === "undefined") return null;
		const cropImageStyle = {
			objectPosition: `${photoCrop.x}% ${photoCrop.y}%`,
			transform: `scale(${photoCrop.zoom})`,
			transformOrigin: `${photoCrop.x}% ${photoCrop.y}%`,
		};

		return createPortal(
			<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
				<div className="relative mx-4 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl animate-modal-panel-in">
					<div className="flex items-center justify-between border-b border-gray-100 p-5">
						<div>
							<h3 className="text-lg font-bold text-gray-800">
								Refine Profile Photo
							</h3>
							<p className="mt-0.5 text-xs text-gray-500 truncate max-w-[280px]">
								{pendingPhotoName}
							</p>
						</div>
						<button
							type="button"
							onClick={closeCropModal}
							className="rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
							aria-label="Close photo crop modal"
						>
							<XCircle className="h-5 w-5" />
						</button>
					</div>

					<div className="space-y-5 p-5">
						<div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_220px]">
							<div>
								<div
									className="relative mx-auto aspect-square w-full max-w-[380px] touch-none select-none overflow-hidden rounded-2xl bg-gray-950 ring-1 ring-gray-200 cursor-grab active:cursor-grabbing"
									onPointerDown={handleCropPointerDown}
									onPointerMove={handleCropPointerMove}
									onPointerUp={endCropDrag}
									onPointerCancel={endCropDrag}
								>
									<img
										ref={cropImageRef}
										src={pendingPhotoSrc}
										alt="Selected profile preview"
										draggable={false}
										className="h-full w-full object-cover transition-transform duration-75"
										style={cropImageStyle}
									/>
									<div className="pointer-events-none absolute inset-0 bg-black/10" />
									<div className="pointer-events-none absolute inset-4 rounded-2xl border-2 border-white shadow-[0_0_0_999px_rgba(0,0,0,0.2)]" />
									<div className="pointer-events-none absolute inset-4 grid grid-cols-3 grid-rows-3 rounded-2xl overflow-hidden">
										{Array.from({ length: 9 }).map((_, index) => (
											<div
												key={index}
												className="border border-white/35"
											/>
										))}
									</div>
									<div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-white">
										Drag to position
									</div>
								</div>
							</div>

							<div className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
								<p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
									Live Preview
								</p>
								<div className="mt-3 flex justify-center">
									<div className="h-28 w-28 overflow-hidden rounded-2xl bg-gray-200 ring-4 ring-white shadow">
										<img
											src={pendingPhotoSrc}
											alt="Cropped avatar preview"
											draggable={false}
											className="h-full w-full object-cover"
											style={cropImageStyle}
										/>
									</div>
								</div>
								<p className="mt-3 text-center text-xs text-gray-500">
									This is how the photo will look in your profile card.
								</p>
								<button
									type="button"
									onClick={resetPhotoCrop}
									className="mt-4 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50"
								>
									Reset Crop
								</button>
							</div>
						</div>
						{photoError && (
							<p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-600">
								{photoError}
							</p>
						)}

						<div className="space-y-4">
							<div>
								<div className="mb-1.5 flex items-center justify-between">
									<label
										htmlFor="photo-zoom"
										className="text-sm font-medium text-gray-700"
									>
										Zoom
									</label>
									<span className="text-xs font-semibold text-gray-500">
										{Math.round(photoCrop.zoom * 100)}%
									</span>
								</div>
								<div className="flex items-center gap-3">
									<button
										type="button"
										onClick={() => adjustPhotoZoom(-0.1)}
										className="h-9 w-9 rounded-lg border border-gray-300 text-lg font-semibold text-gray-600 transition-colors hover:bg-gray-50"
										aria-label="Zoom out"
									>
										-
									</button>
									<input
										id="photo-zoom"
										type="range"
										min="1"
										max="2.5"
										step="0.01"
										value={photoCrop.zoom}
										onChange={(event) =>
											handleCropValueChange("zoom", event.target.value)
										}
										className="w-full accent-teal-600"
									/>
									<button
										type="button"
										onClick={() => adjustPhotoZoom(0.1)}
										className="h-9 w-9 rounded-lg border border-gray-300 text-lg font-semibold text-gray-600 transition-colors hover:bg-gray-50"
										aria-label="Zoom in"
									>
										+
									</button>
								</div>
							</div>
						</div>

						<div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
							<button
								type="button"
								onClick={closeCropModal}
								className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50"
							>
								Cancel
							</button>
							<button
								type="button"
								onClick={applyCroppedPhoto}
								disabled={isSavingProfilePhoto}
								className="rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
							>
								{isSavingProfilePhoto ? "Saving..." : "Apply Photo"}
							</button>
						</div>
					</div>
				</div>
			</div>,
			document.body,
		);
	};
	return (
		<div className="max-w-7xl mx-auto space-y-6">
			{renderPhotoCropModal()}
			{/* Header Card */}
			<div className="bg-gradient-to-r from-teal-600 via-cyan-600 to-teal-700 rounded-2xl p-6 lg:p-8 text-white relative overflow-hidden">
				<div className="absolute inset-0 opacity-10">
					<div className="absolute -right-20 -top-20 w-60 h-60 rounded-full bg-white" />
					<div className="absolute -left-10 -bottom-10 w-40 h-40 rounded-full bg-white" />
					<div className="absolute right-1/3 bottom-0 w-32 h-32 rounded-full bg-white" />
				</div>
				<div className="relative flex flex-col md:flex-row items-center md:items-start gap-6">
					{/* Avatar */}
					<div className="relative group">
						<div className="w-28 h-28 overflow-hidden rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-4xl font-bold shadow-xl ring-4 ring-white/20">
							{profilePhotoPreview ? (
								<img
									src={profilePhotoPreview}
									alt={`${teacherInfo.name} profile`}
									className="h-full w-full object-cover"
								/>
							) : (
								teacherInfo.avatar
							)}
						</div>
						<input
							ref={fileInputRef}
							type="file"
							accept=".jpg,.jpeg,image/jpeg"
							onChange={handlePhotoFileChange}
							className="hidden"
						/>
						<button
							type="button"
							onClick={openPhotoPicker}
							className="absolute -bottom-2 -right-2 w-8 h-8 bg-white rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform"
							aria-label="Upload profile photo"
						>
							<Camera className="w-4 h-4 text-teal-600" />
						</button>
						<div className="absolute -bottom-1 -left-1 px-2 py-0.5 bg-emerald-500 rounded-md text-[10px] font-bold text-white shadow">
							TEACHER
						</div>
					</div>

					<div className="text-center md:text-left flex-1">
						<h1 className="text-2xl lg:text-3xl font-bold">
							{teacherInfo.name}
						</h1>
						<p className="text-teal-200 mt-1 text-sm max-w-lg">
							{teacherInfo.bio}
						</p>
						<div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mt-3">
							<span className="flex items-center gap-1.5 text-teal-200 text-sm">
								<Hash className="w-3.5 h-3.5" /> {teacherInfo.id}
							</span>
							<span className="flex items-center gap-1.5 text-teal-200 text-sm">
								<MapPin className="w-3.5 h-3.5" /> {teacherInfo.campus}
							</span>
						</div>
						<div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mt-3">
							<span className="px-3 py-1 bg-white/15 rounded-full text-xs font-medium backdrop-blur-sm">
								🎹 {teacherInfo.majorInstrument}
							</span>
							<span className="px-3 py-1 bg-white/15 rounded-full text-xs font-medium backdrop-blur-sm">
								{teacherInfo.yearsOfExperience} Years Exp.
							</span>
							<span className="px-3 py-1 bg-white/15 rounded-full text-xs font-medium backdrop-blur-sm">
								{teacherInfo.specialization}
							</span>
						</div>
					</div>

					<div className="hidden lg:flex flex-col items-end gap-2 text-sm">
						<span className="flex items-center gap-2 text-teal-200">
							<Calendar className="w-4 h-4" /> Joined: {teacherInfo.joinedDate}
						</span>
						<span className="flex items-center gap-2 text-teal-200">
							<Briefcase className="w-4 h-4" /> {teacherInfo.yearsOfExperience}{" "}
							Years Experience
						</span>
						<span className="flex items-center gap-2 text-teal-200">
							<UserCheck className="w-4 h-4" /> Coordinator:{" "}
							{assignedCoordinator}
						</span>
					</div>
				</div>
			</div>

			<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
				{/* Left Column */}
				<div className="space-y-6">
					{/* Basic Details */}
					<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
						<div className="p-5 border-b border-gray-100 flex items-center gap-2">
							<User className="w-5 h-5 text-teal-600" />
							<h3 className="font-bold text-gray-800">Teacher Information</h3>
						</div>
						<div className="p-5 space-y-4">
							{[
								{ label: "Full Name", value: teacherInfo.name, icon: User },
								{ label: "Teacher ID", value: teacherInfo.id, icon: Hash },
								{ label: "Email", value: teacherInfo.email, icon: Mail },
								{ label: "Phone", value: teacherInfo.phone, icon: Phone },
								{ label: "Campus", value: teacherInfo.campus, icon: MapPin },
								{
									label: "Assigned Coordinator",
									value: assignedCoordinator,
									icon: UserCheck,
								},
								{
									label: "Joined",
									value: teacherInfo.joinedDate,
									icon: Calendar,
								},
								{
									label: "Experience",
									value: `${teacherInfo.yearsOfExperience} Years`,
									icon: Briefcase,
								},
							].map((field) => (
								<div key={field.label} className="flex items-start gap-3">
									<div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center flex-shrink-0 mt-0.5">
										<field.icon className="w-4 h-4 text-teal-500" />
									</div>
									<div className="min-w-0 flex-1">
										<p className="text-xs text-gray-400 uppercase tracking-wider font-medium">
											{field.label}
										</p>
										<p className="text-sm text-gray-800 font-medium mt-0.5 truncate">
											{field.value}
										</p>
									</div>
								</div>
							))}
						</div>
					</div>

					{/* Profile Picture Permission Note */}
					<div className="bg-teal-50 rounded-2xl p-4 border border-teal-200">
						<div className="flex items-start gap-3">
							<Camera className="w-5 h-5 text-teal-600 flex-shrink-0 mt-0.5" />
							<div>
								<p className="text-sm font-semibold text-teal-800">
									Profile Picture
								</p>
								<p className="text-xs text-teal-600 mt-0.5">
									Upload JPG or JPEG only. Maximum file size: 2MB.
								</p>
								{photoError && (
									<p className="mt-2 text-xs font-medium text-red-600">
										{photoError}
									</p>
								)}
							</div>
						</div>
					</div>
				</div>

				{/* Middle Column */}
				<div className="space-y-6">
					{/* Degrees & Specialization */}
					<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
						<div className="p-5 border-b border-gray-100 flex items-center gap-2">
							<GraduationCap className="w-5 h-5 text-teal-600" />
							<h3 className="font-bold text-gray-800">Qualifications</h3>
							<span
								className="ml-auto flex items-center gap-1 text-xs text-gray-400"
								title="Admin approval required for changes"
							>
								<Shield className="w-3.5 h-3.5" /> Admin Locked
							</span>
						</div>
						<div className="p-5 space-y-4">
							{/* Degrees */}
							<div>
								<p className="text-xs text-gray-400 uppercase tracking-wider font-semibold mb-2">
									Degrees
								</p>
								<div className="space-y-2">
									{teacherInfo.degrees.map((deg) => (
										<div
											key={deg}
											className="flex items-center gap-2 p-2.5 rounded-xl bg-gray-50 border border-gray-100"
										>
											<Award className="w-4 h-4 text-teal-500 flex-shrink-0" />
											<span className="text-sm text-gray-700 font-medium">
												{deg}
											</span>
										</div>
									))}
								</div>
							</div>

							{/* Specialization */}
							<div>
								<p className="text-xs text-gray-400 uppercase tracking-wider font-semibold mb-2">
									Specialization
								</p>
								<div className="p-3 rounded-xl bg-teal-50 border border-teal-200">
									<p className="text-sm font-semibold text-teal-800">
										{teacherInfo.specialization}
									</p>
								</div>
							</div>

							{/* Major Instrument */}
							<div>
								<p className="text-xs text-gray-400 uppercase tracking-wider font-semibold mb-2">
									Major Instrument
								</p>
								<div className="p-3 rounded-xl bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 flex items-center gap-3">
									<span className="text-2xl">🎹</span>
									<div>
										<p className="text-sm font-bold text-indigo-800">
											{teacherInfo.majorInstrument}
										</p>
										<p className="text-xs text-indigo-500">Primary</p>
									</div>
								</div>
							</div>

							{/* Minor Instruments */}
							<div>
								<p className="text-xs text-gray-400 uppercase tracking-wider font-semibold mb-2">
									Minor Instruments
								</p>
								<div className="flex flex-wrap gap-2">
									{teacherInfo.minorInstruments.map((inst) => (
										<span
											key={inst}
											className="px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700 text-sm font-medium border border-gray-200"
										>
											{inst}
										</span>
									))}
								</div>
							</div>
						</div>
					</div>

					{/* Editable Fields Info */}
					<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
						<div className="p-5 border-b border-gray-100 flex items-center gap-2">
							<Edit3 className="w-5 h-5 text-teal-600" />
							<h3 className="font-bold text-gray-800">Edit Permissions</h3>
						</div>
						<div className="p-5">
							<div className="overflow-x-auto">
								<table className="w-full text-sm">
									<thead>
										<tr className="text-xs text-gray-500 uppercase tracking-wider border-b border-gray-100">
											<th className="py-2 text-left font-semibold">Field</th>
											<th className="py-2 text-center font-semibold">
												Editable
											</th>
											<th className="py-2 text-center font-semibold">
												Approval
											</th>
										</tr>
									</thead>
									<tbody className="divide-y divide-gray-50">
										{[
											{
												field: "Profile Picture",
												editable: true,
												approval: "No",
											},
											{
												field: "Degree",
												editable: false,
												approval: "Admin Approval",
											},
											{
												field: "Specialization",
												editable: false,
												approval: "Admin Approval",
											},
											{
												field: "Instrument Expertise",
												editable: false,
												approval: "Admin Approval",
											},
										].map((row) => (
											<tr key={row.field} className="hover:bg-gray-50">
												<td className="py-3 text-gray-700 font-medium">
													{row.field}
												</td>
												<td className="py-3 text-center">
													{row.editable ? (
														<CheckCircle2 className="w-4 h-4 text-emerald-500 mx-auto" />
													) : (
														<XCircle className="w-4 h-4 text-red-400 mx-auto" />
													)}
												</td>
												<td className="py-3 text-center">
													<span
														className={`text-xs px-2 py-0.5 rounded-full font-medium ${row.approval === "No" ? "bg-gray-100 text-gray-500" : "bg-amber-100 text-amber-700"}`}
													>
														{row.approval}
													</span>
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						</div>
					</div>
				</div>

				{/* Right Column */}
				<div className="space-y-6">
					{/* Board Assignment */}
					<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
						<button
							onClick={() =>
								setExpandedSection(
									expandedSection === "boards" ? null : "boards",
								)
							}
							className="w-full p-5 flex items-center gap-2 hover:bg-gray-50 transition-colors"
						>
							<BookOpen className="w-5 h-5 text-teal-600" />
							<h3 className="font-bold text-gray-800">Assigned Boards</h3>
							<span className="ml-auto text-xs bg-teal-100 text-teal-600 px-2 py-0.5 rounded-full font-medium">
								{
									teacherInfo.assignedBoards.filter(
										(b) => b.status === "Active",
									).length
								}{" "}
								Active
							</span>
							{expandedSection === "boards" ? (
								<ChevronUp className="w-4 h-4 text-gray-400" />
							) : (
								<ChevronDown className="w-4 h-4 text-gray-400" />
							)}
						</button>
						{expandedSection === "boards" && (
							<div className="px-5 pb-5 space-y-3 animate-fade-in">
								{teacherInfo.assignedBoards.map((board) => (
									<div
										key={board.name}
										className={`p-4 rounded-xl border flex items-center justify-between ${boardStatusColors[board.status]}`}
									>
										<div className="flex items-center gap-3">
											<div
												className={`w-3 h-3 rounded-full ${board.status === "Active" ? "bg-emerald-500" : "bg-gray-400"}`}
											/>
											<span className="text-sm font-semibold">
												{board.name}
											</span>
										</div>
										<span
											className={`text-xs px-2 py-0.5 rounded-full font-medium ${board.status === "Active" ? "bg-emerald-200 text-emerald-800" : "bg-gray-200 text-gray-600"}`}
										>
											{board.status}
										</span>
									</div>
								))}
								<p className="text-xs text-gray-400 flex items-center gap-1 mt-1">
									<Shield className="w-3 h-3" /> Board assignments are managed
									by Admin
								</p>
							</div>
						)}
					</div>

					{/* Pending Change Requests */}
					<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
						<button
							onClick={() => setShowPendingReqs(!showPendingReqs)}
							className="w-full p-5 flex items-center gap-2 hover:bg-gray-50 transition-colors"
						>
							<Clock className="w-5 h-5 text-amber-500" />
							<h3 className="font-bold text-gray-800">Pending Requests</h3>
							{teacherInfo.pendingRequests.length > 0 && (
								<span className="ml-auto text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
									{teacherInfo.pendingRequests.length} pending
								</span>
							)}
							{showPendingReqs ? (
								<ChevronUp className="w-4 h-4 text-gray-400" />
							) : (
								<ChevronDown className="w-4 h-4 text-gray-400" />
							)}
						</button>
						{showPendingReqs && (
							<div className="px-5 pb-5 space-y-3 animate-fade-in">
								{teacherInfo.pendingRequests.length === 0 ? (
									<p className="text-sm text-gray-400 text-center py-4">
										No pending requests
									</p>
								) : (
									teacherInfo.pendingRequests.map((req) => (
										<div
											key={`${req.field}-${req.requestedOn}`}
											className="p-4 rounded-xl bg-amber-50 border border-amber-200"
										>
											<div className="flex items-start justify-between">
												<div>
													<div className="flex items-center gap-2">
														<span className="text-xs font-bold text-amber-700 uppercase">
															{req.field}
														</span>
														<span
															className={`text-xs px-2 py-0.5 rounded-full font-medium ${requestStatusColors[req.status]}`}
														>
															{req.status}
														</span>
													</div>
													<p className="text-sm font-medium text-gray-800 mt-1">
														{req.value}
													</p>
													<p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
														<Calendar className="w-3 h-3" /> Requested:{" "}
														{req.requestedOn}
													</p>
												</div>
												<AlertCircle className="w-5 h-5 text-amber-500 flex-shrink-0" />
											</div>
										</div>
									))
								)}

								{/* Request New Change */}
								<button className="w-full py-2.5 bg-teal-50 text-teal-700 rounded-xl text-sm font-medium hover:bg-teal-100 transition-colors flex items-center justify-center gap-2 border border-teal-200">
									<Send className="w-4 h-4" /> Request New Change
								</button>

								<div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
									<p className="text-xs text-gray-500 flex items-center gap-1">
										<Shield className="w-3.5 h-3.5 text-gray-400" />
										All change requests remain locked until Admin approves them.
									</p>
								</div>
							</div>
						)}
					</div>

					{/* Quick Stats */}
					<div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
						<h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
							<Star className="w-5 h-5 text-teal-600" /> Quick Stats
						</h3>
						<div className="grid grid-cols-2 gap-3">
							{[
								{
									label: "Classes",
									value: "3",
									icon: BookOpen,
									color: "bg-indigo-50 text-indigo-600",
								},
								{
									label: "Students",
									value: "82",
									icon: User,
									color: "bg-purple-50 text-purple-600",
								},
								{
									label: "Materials",
									value: "38",
									icon: FileText,
									color: "bg-amber-50 text-amber-600",
								},
								{
									label: "Exams",
									value: "18",
									icon: Award,
									color: "bg-emerald-50 text-emerald-600",
								},
							].map((stat) => (
								<div
									key={stat.label}
									className="p-3 rounded-xl bg-gray-50 border border-gray-100 text-center"
								>
									<div
										className={`w-8 h-8 rounded-lg mx-auto flex items-center justify-center ${stat.color}`}
									>
										<stat.icon className="w-4 h-4" />
									</div>
									<p className="text-xl font-bold text-gray-800 mt-2">
										{stat.value}
									</p>
									<p className="text-xs text-gray-500">{stat.label}</p>
								</div>
							))}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
};
export { TeacherProfile };
