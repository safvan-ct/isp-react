import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { getCourseDetails, getLessonDetails } from "../services/coursesApi";
import { getSiteLanguage } from "../../../services/siteLanguage";

export default function LearningPage() {
	const { courseId, lessonSlug } = useParams();
	const navigate = useNavigate();

	// Core State
	const [course, setCourse] = useState(null);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState(null);

	// Remote lesson data cache: mapping slug -> API response
	const [fetchedLessons, setFetchedLessons] = useState({});
	const [isLessonLoading, setIsLessonLoading] = useState(false);

	// UI Layout State
	const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
	const [activeTab, setActiveTab] = useState("overview"); // 'overview', 'concepts', 'references', 'quiz', 'tutor', 'notes'

	// Lesson Completion State
	const [completedLessons, setCompletedLessons] = useState(() => {
		try {
			const saved = localStorage.getItem(`completed_lessons_${courseId}`);
			return saved ? JSON.parse(saved) : [];
		} catch {
			return [];
		}
	});

	// Study Notes State
	const [userNote, setUserNote] = useState("");
	const [savedNotes, setSavedNotes] = useState(() => {
		try {
			const saved = localStorage.getItem(`saved_notes_${courseId}`);
			return saved ? JSON.parse(saved) : [];
		} catch {
			return [];
		}
	});

	// AI Quiz State
	const [quizSelectedAnswers, setQuizSelectedAnswers] = useState({});
	const [isQuizRegenerating, setIsQuizRegenerating] = useState(false);

	// AI Ustadh Tutor State
	const [tutorInput, setTutorInput] = useState("");
	const [tutorChats, setTutorChats] = useState({});
	const [isTutorLoading, setIsTutorLoading] = useState(false);
	const tutorChatEndRef = useRef(null);

	// Modal State (Reflection & Roots)
	const [modalData, setModalData] = useState(null); // { title, content }

	// Toast State
	const [toast, setToast] = useState(null); // { message, isError }
	const toastTimeoutRef = useRef(null);

	const showToast = useCallback((message, isError = false) => {
		if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
		setToast({ message, isError });
		toastTimeoutRef.current = setTimeout(() => {
			setToast(null);
		}, 3000);
	}, []);

	// Audio simulation state
	const [isPlayingAudio, setIsPlayingAudio] = useState(false);

	// Fetch Course Details from API
	const fetchCourse = useCallback(async () => {
		if (!courseId) return;
		setIsLoading(true);
		setError(null);

		try {
			const lang = getSiteLanguage() || "en";
			const data = await getCourseDetails(courseId, lang);
			if (data) {
				setCourse(data);
			} else {
				throw new Error("No course data returned");
			}
		} catch (err) {
			console.warn("Could not load course details from API:", err);
			// We will still attempt to load individual lesson data via fetchLesson
		} finally {
			setIsLoading(false);
		}
	}, [courseId]);

	useEffect(() => {
		fetchCourse();
	}, [fetchCourse]);

	// Fetch single lesson data from API endpoint lessons/{lesson_slug}?translation=en
	const fetchLesson = useCallback(async (slug) => {
		if (!slug) return;
		setIsLessonLoading(true);
		try {
			const lang = getSiteLanguage() || "en";
			const remoteLesson = await getLessonDetails(slug, lang);
			if (remoteLesson) {
				setFetchedLessons((prev) => ({
					...prev,
					[slug]: remoteLesson,
				}));

				// If course details weren't loaded but lesson has course info, backfill course
				if (remoteLesson.course) {
					setCourse((prevCourse) => {
						if (!prevCourse) {
							return {
								slug: remoteLesson.course.slug || courseId,
								title: remoteLesson.course.title,
								translation: { title: remoteLesson.course.title },
								modules: remoteLesson.module ? [remoteLesson.module] : [],
							};
						}
						return prevCourse;
					});
				}
			}
		} catch (err) {
			console.warn(`Could not load remote lesson data for slug "${slug}":`, err?.message || err);
		} finally {
			setIsLessonLoading(false);
		}
	}, [courseId]);

	// Extract normalized modules & all lessons list
	const modules = useMemo(() => {
		if (!course) return [];
		return course.modules || [];
	}, [course]);

	const allLessons = useMemo(() => {
		const list = [];
		if (modules.length > 0) {
			modules.forEach((mod, mIndex) => {
				(mod.lessons || []).forEach((les, lIndex) => {
					const s = les.slug || les.id || `lesson-${mIndex + 1}-${lIndex + 1}`;
					list.push({
						...les,
						id: les.id,
						slug: String(s),
						number: `${mIndex + 1}.${lIndex + 1}`,
						title: les.translation?.title || les.title || `Lesson ${mIndex + 1}.${lIndex + 1}`,
						subtitle: les.translation?.desc || les.desc || mod.title || "",
						moduleTitle: mod.title || `Module ${mIndex + 1}`,
						moduleIndex: mIndex,
						lessonIndex: lIndex,
					});
				});
			});
		} else if (lessonSlug) {
			// If modules are empty, provide at least the current lesson
			list.push({
				id: 1,
				slug: lessonSlug,
				number: "1.1",
				title: lessonSlug.replace(/-/g, " "),
				subtitle: "",
				moduleTitle: "Curriculum",
				moduleIndex: 0,
				lessonIndex: 0,
			});
		}
		return list;
	}, [modules, lessonSlug]);

	// Fetch current lesson data from API when target changes
	useEffect(() => {
		const targetSlug = lessonSlug || allLessons[0]?.slug;
		if (targetSlug && !fetchedLessons[targetSlug]) {
			fetchLesson(targetSlug);
		}
	}, [lessonSlug, allLessons, fetchedLessons, fetchLesson]);

	// Determine active lesson merged with remote API payload
	const activeLesson = useMemo(() => {
		if (allLessons.length === 0 && !lessonSlug) return null;
		let baseLesson = allLessons[0] || { slug: lessonSlug, title: lessonSlug };
		if (lessonSlug) {
			const found = allLessons.find(
				(l) =>
					l.slug.toLowerCase() === lessonSlug.toLowerCase() ||
					String(l.id) === String(lessonSlug),
			);
			if (found) baseLesson = found;
		}

		const remote = fetchedLessons[baseLesson.slug] || (lessonSlug ? fetchedLessons[lessonSlug] : null);
		if (!remote) return baseLesson;

		return {
			...baseLesson,
			...remote,
			id: remote.id || baseLesson.id,
			slug: remote.slug || baseLesson.slug,
			number: baseLesson.number || "1.1",
			title: remote.translation?.title || remote.title || baseLesson.title,
			subtitle: remote.translation?.desc || remote.subtitle || remote.desc || baseLesson.subtitle || "",
			content: remote.content || { notes: "", key_notes: [] },
			references: remote.references || [],
			course: remote.course || course,
			module: remote.module || baseLesson.module,
		};
	}, [allLessons, lessonSlug, fetchedLessons, course]);

	const currentLessonIndex = useMemo(() => {
		if (!activeLesson || allLessons.length === 0) return -1;
		return allLessons.findIndex(
			(l) => l.slug === activeLesson.slug || (l.id && l.id === activeLesson.id),
		);
	}, [allLessons, activeLesson]);

	const prevLesson = currentLessonIndex > 0 ? allLessons[currentLessonIndex - 1] : null;
	const nextLesson =
		currentLessonIndex >= 0 && currentLessonIndex < allLessons.length - 1
			? allLessons[currentLessonIndex + 1]
			: null;

	// Actions
	const toggleCompletion = (slugKey) => {
		setCompletedLessons((prev) => {
			const isDone = prev.includes(slugKey);
			const updated = isDone ? prev.filter((s) => s !== slugKey) : [...prev, slugKey];
			try {
				localStorage.setItem(`completed_lessons_${courseId}`, JSON.stringify(updated));
			} catch (e) {
				console.error(e);
			}
			showToast(isDone ? `Lesson marked incomplete` : `Lesson marked completed!`);
			return updated;
		});
	};

	const resetProgress = () => {
		setCompletedLessons([]);
		try {
			localStorage.setItem(`completed_lessons_${courseId}`, JSON.stringify([]));
		} catch (e) {
			console.error(e);
		}
		showToast("Course progress reset.");
	};

	const handleSaveNote = () => {
		if (!userNote.trim() || !activeLesson) return;
		const newNote = {
			id: Date.now(),
			lessonSlug: activeLesson.slug,
			lessonTitle: activeLesson.title,
			text: userNote.trim(),
			time: new Date().toLocaleDateString(),
		};
		const updated = [newNote, ...savedNotes];
		setSavedNotes(updated);
		setUserNote("");
		try {
			localStorage.setItem(`saved_notes_${courseId}`, JSON.stringify(updated));
		} catch (e) {
			console.error(e);
		}
		showToast("Study note saved successfully!");
	};

	const handleDeleteNote = (noteId) => {
		const updated = savedNotes.filter((n) => n.id !== noteId);
		setSavedNotes(updated);
		try {
			localStorage.setItem(`saved_notes_${courseId}`, JSON.stringify(updated));
		} catch (e) {
			console.error(e);
		}
		showToast("Note deleted.");
	};

	const copyQuote = (text) => {
		if (navigator.clipboard) {
			navigator.clipboard.writeText(text);
			showToast("Citation copied to clipboard!");
		}
	};

	const playAudioSample = (title) => {
		setIsPlayingAudio(true);
		try {
			const ctx = new (window.AudioContext || window.webkitAudioContext)();
			const osc = ctx.createOscillator();
			const gain = ctx.createGain();
			osc.connect(gain);
			gain.connect(ctx.destination);
			osc.frequency.setValueAtTime(432, ctx.currentTime);
			gain.gain.setValueAtTime(0.08, ctx.currentTime);
			osc.start();
			osc.stop(ctx.currentTime + 0.35);
		} catch {}
		setTimeout(() => {
			setIsPlayingAudio(false);
			showToast(`Playing audio recitation for ${title}`);
		}, 600);
	};

	// Modal Triggers for Reference Reflections
	const triggerReferenceModal = (refItem) => {
		setModalData({
			title: `✨ Scriptural Reflection: ${refItem.title}`,
			content: (
				<div className="space-y-3">
					{refItem.translations?.ar && (
						<div className="p-3.5 rounded-3 mb-3 text-center" style={{ backgroundColor: "var(--desert-sand)", border: "1px solid var(--desert-dune)" }}>
							<p className="font-quranic text-end fs-4 mb-2" dir="rtl" style={{ color: "var(--desert-night)", lineHeight: "2.2" }}>
								{refItem.translations.ar}
							</p>
						</div>
					)}
					{refItem.simplified && (
						<div className="mb-3">
							<h6 className="fw-bold text-dark mb-1">Summary & Insight</h6>
							<p className="small text-muted mb-0" style={{ lineHeight: "1.7" }}>
								{refItem.simplified}
							</p>
						</div>
					)}
					{refItem.translations?.en && (
						<div className="p-3 rounded-3 bg-light border mb-3">
							<span className="small text-dark fw-semibold">
								"{refItem.translations.en}"
							</span>
						</div>
					)}
					{refItem.quran_references?.length > 0 && (
						<div className="mb-2">
							<strong className="small text-dark d-block mb-1">Quran Citations:</strong>
							<div className="d-flex flex-wrap gap-1.5">
								{refItem.quran_references.map((q, idx) => (
									<span key={idx} className="badge bg-secondary-subtle text-dark border">
										Surah {q.surah_number}:{q.verse_no}
									</span>
								))}
							</div>
						</div>
					)}
					{refItem.hadith_references?.length > 0 && (
						<div>
							<strong className="small text-dark d-block mb-1">Hadith Citations:</strong>
							<div className="d-flex flex-wrap gap-1.5">
								{refItem.hadith_references.map((h, idx) => (
									<span key={idx} className="badge bg-warning-subtle text-dark border border-warning">
										{h.book} #{h.hadith_number}
									</span>
								))}
							</div>
						</div>
					)}
				</div>
			),
		});
	};

	// Tutor Chat Submission
	const handleTutorSubmit = (e) => {
		e.preventDefault();
		if (!tutorInput.trim() || !activeLesson) return;
		const query = tutorInput.trim();
		setTutorInput("");

		const currentHistory = tutorChats[activeLesson.slug] || [];
		const updated = [...currentHistory, { role: "user", text: query }];
		setTutorChats({ ...tutorChats, [activeLesson.slug]: updated });
		setIsTutorLoading(true);

		setTimeout(() => {
			let response = `Regarding <strong>${activeLesson.title}</strong>: Islamic scholarship emphasizes sincere surrender to Allah and adherence to prophetic wisdom. As highlighted in this lesson's notes, knowledge leads to spiritual tranquility and righteous action.`;
			if (query.toLowerCase().includes("reference") || query.toLowerCase().includes("source")) {
				response = `This lesson draws upon classical texts and Quranic foundations. Review the References tab for detailed citations including ${activeLesson.references?.[0]?.title || "primary sources"}.`;
			} else if (query.toLowerCase().includes("key") || query.toLowerCase().includes("concept")) {
				response = `The key takeaways for this lesson include: ${activeLesson.content?.key_notes?.map((kn) => kn.title).join(", ") || "monotheistic faith and practical submission"}.`;
			}

			setTutorChats((prev) => ({
				...prev,
				[activeLesson.slug]: [...(prev[activeLesson.slug] || []), { role: "model", text: response }],
			}));
			setIsTutorLoading(false);
		}, 750);
	};

	const askTutorDirect = (promptText) => {
		setActiveTab("tutor");
		setTutorInput(promptText);
	};

	// Quiz Selection
	const handleQuizSelect = (qIdx, optIdx) => {
		if (quizSelectedAnswers[qIdx] !== undefined) return;
		setQuizSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
	};

	const handleRegenerateQuiz = () => {
		setIsQuizRegenerating(true);
		setQuizSelectedAnswers({});
		setTimeout(() => {
			setIsQuizRegenerating(false);
			showToast("Quiz refreshed with adaptive questions!");
		}, 500);
	};

	// Derived Dynamic Quiz Questions from Key Notes & Lesson Content
	const quizQuestions = useMemo(() => {
		const keyNotes = activeLesson?.content?.key_notes || [];
		if (keyNotes.length >= 2) {
			return keyNotes.slice(0, 3).map((kn, idx) => ({
				question: `According to this lesson, what is the core meaning of "${kn.title}"?`,
				options: [
					kn.desc,
					"A temporary philosophical speculation without authentic foundation.",
					"An unrelated historical narrative from early commentators.",
					"None of the above options.",
				],
				correctIndex: 0,
				explanation: `${kn.title}: ${kn.desc}`,
			}));
		}
		return [
			{
				question: `What is the primary theme explored in "${activeLesson?.title || "this lesson"}"?`,
				options: [
					activeLesson?.content?.notes ? "Understanding authentic Islamic principles and divine guidance" : "Foundational Islamic knowledge",
					"Secular philosophical speculation",
					"Unverified traditions without transmission chains",
					"None of the above",
				],
				correctIndex: 0,
				explanation: "Authentic Islamic sciences are grounded in divine revelation and prophetic guidance.",
			},
		];
	}, [activeLesson]);

	if (isLoading && !course && Object.keys(fetchedLessons).length === 0) {
		return (
			<div className="container py-5 text-center d-flex flex-column align-items-center justify-content-center" style={{ minHeight: "80vh" }}>
				<div className="spinner-border text-warning" role="status" style={{ width: "3.5rem", height: "3.5rem" }}>
					<span className="visually-hidden">Loading Classroom...</span>
				</div>
				<p className="text-muted mt-3 fw-semibold">Loading Classroom & Syllabus...</p>
			</div>
		);
	}

	const courseTitle = course?.translation?.title || course?.title || activeLesson?.course?.title || courseId?.replace(/-/g, " ");
	const totalLessonsCount = allLessons.length;
	const completedCount = completedLessons.length;
	const progressPercent = totalLessonsCount > 0 ? Math.round((completedCount / totalLessonsCount) * 100) : 0;
	const isCurrentLessonDone = activeLesson ? completedLessons.includes(activeLesson.slug) : false;
	const currentTutorHistory = activeLesson ? tutorChats[activeLesson.slug] || [] : [];
	const keyNotes = activeLesson?.content?.key_notes || [];
	const references = activeLesson?.references || [];

	return (
		<div className="text-start" style={{ backgroundColor: "var(--desert-sand)", minHeight: "92vh" }}>
			{/* Toast Notification */}
			{toast && (
				<div
					className="lms-toast position-fixed bottom-0 end-0 p-3"
					style={{ zIndex: 1100 }}
				>
					<div
						className={`alert ${toast.isError ? "alert-danger" : "alert-dark text-white"} shadow-lg rounded-4 d-flex align-items-center gap-2 mb-0 py-2.5 px-3.5`}
						style={{ background: toast.isError ? "" : "var(--desert-night)" }}
					>
						<i className={`bi ${toast.isError ? "bi-exclamation-triangle" : "bi-check-circle-fill text-warning"} fs-5`}></i>
						<span className="small fw-semibold">{toast.message}</span>
					</div>
				</div>
			)}

			{/* Sub-Header Navigation & Progression Bar */}
			<div className="lms-sub-bar">
				<div className="container-xl px-2 px-md-3 d-flex align-items-center justify-content-between gap-3">
					<div className="lms-title-wrap d-flex align-items-center gap-3">
						<button
							type="button"
							className="btn btn-sm btn-light border d-lg-none"
							onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
							aria-label="Toggle Syllabus"
						>
							<i className="bi bi-list fs-5"></i>
						</button>

						<div className="lms-title-wrap d-flex align-items-center gap-2.5">
							<div
								className="lms-title-icon rounded-3 d-flex align-items-center justify-content-center text-white shadow-xs flex-shrink-0"
								style={{
									width: "38px",
									height: "38px",
									background: "linear-gradient(135deg, var(--desert-terracotta), var(--desert-gold))",
								}}
							>
								<i className="bi bi-mortarboard fs-5"></i>
							</div>
							<div className="lms-title-wrap">
								<div className="d-flex align-items-center gap-1.5">
									<span
										className="badge px-2 py-0.5 rounded-pill text-uppercase fw-bold"
										style={{
											fontSize: "0.65rem",
											backgroundColor: "rgba(163, 88, 57, 0.12)",
											color: "var(--desert-terracotta)",
										}}
									>
										Curriculum
									</span>
									<span
										className="badge px-2 py-0.5 rounded-pill fw-semibold border d-none d-sm-inline-block"
										style={{
											fontSize: "0.65rem",
											backgroundColor: "rgba(194, 150, 83, 0.15)",
											color: "var(--desert-night)",
											borderColor: "rgba(194, 150, 83, 0.35)",
										}}
									>
										Live API
									</span>
								</div>
								<h1 className="fw-bold mb-0 text-dark text-truncate fs-6" style={{ maxWidth: "340px" }}>
									{courseTitle}
								</h1>
							</div>
						</div>
					</div>

					{/* Header Right Actions */}
					<div className="d-flex align-items-center gap-2 sm:gap-3">
						{/* Progress widget */}
						<div
							className="d-none d-sm-flex align-items-center gap-2.5 px-3 py-1.5 rounded-pill border"
							style={{ backgroundColor: "var(--desert-sand)", borderColor: "var(--desert-dune)" }}
						>
							<span className="small text-muted fw-semibold">Progress</span>
							<div
								className="progress"
								style={{ width: "80px", height: "7px", backgroundColor: "var(--desert-dune)", borderRadius: "4px" }}
							>
								<div
									className="progress-bar"
									role="progressbar"
									style={{ width: `${progressPercent}%`, backgroundColor: "var(--desert-terracotta)", borderRadius: "4px" }}
									aria-valuenow={progressPercent}
									aria-valuemin="0"
									aria-valuemax="100"
								></div>
							</div>
							<span className="small fw-bold" style={{ color: "var(--desert-terracotta)" }}>
								{progressPercent}%
							</span>
						</div>

						{/* Quick AI Ustadh Trigger */}
						<button
							type="button"
							className="btn btn-sm fw-bold d-flex align-items-center gap-1.5 rounded-pill px-3 py-1.5 shadow-xs"
							style={{
								backgroundColor: "rgba(194, 150, 83, 0.15)",
								color: "var(--desert-night)",
								border: "1px solid var(--desert-gold)",
							}}
							onClick={() => setActiveTab("tutor")}
							aria-label="Ask AI Ustadh"
						>
							<i className="bi bi-stars" style={{ color: "var(--desert-gold)" }}></i>
							<span className="d-none d-sm-inline">Ask AI Ustadh</span>
						</button>

						<Link
							to={`/course/${course?.slug || courseId}`}
							className="btn btn-sm btn-outline-secondary rounded-pill px-2.5 py-1.5 d-none d-md-flex align-items-center gap-1"
							title="Back to Course Details"
						>
							<i className="bi bi-arrow-left"></i>
							<span className="small">Overview</span>
						</Link>
					</div>
				</div>
			</div>

			{/* Main Container Layout */}
			<div className="container-xl px-2 px-md-3 py-4 d-flex flex-column flex-lg-row gap-4 align-items-start position-relative">
				{/* Sidebar Navigation Drawer */}
				<aside
					id="sidebar-drawer"
					className={`lms-sidebar ${isMobileSidebarOpen ? "open" : ""}`}
				>
					{/* Mobile Drawer Header */}
					<div className="d-flex align-items-center justify-content-between pb-3 border-bottom d-lg-none mb-3">
						<div className="d-flex align-items-center gap-2">
							<i className="bi bi-compass fs-5" style={{ color: "var(--desert-terracotta)" }}></i>
							<span className="fw-bold text-dark fs-6">Course Navigation</span>
						</div>
						<button
							type="button"
							className="btn btn-sm btn-light border rounded-circle p-1 d-flex align-items-center justify-content-center"
							style={{ width: "32px", height: "32px" }}
							onClick={() => setIsMobileSidebarOpen(false)}
							aria-label="Close navigation"
						>
							<i className="bi bi-x-lg text-dark"></i>
						</button>
					</div>

					{/* Module Meta Card */}
					<div className="lms-meta-card">
						<div
							className="d-flex align-items-center justify-content-between mb-1"
							style={{ fontSize: "0.75rem" }}
						>
							<span
								className="fw-bold text-uppercase"
								style={{ color: "var(--desert-terracotta)", letterSpacing: "0.5px" }}
							>
								{activeLesson?.module?.title || "Module"}
							</span>
							<span
								className="fw-bold text-uppercase"
								style={{ color: "var(--desert-terracotta)", letterSpacing: "0.5px" }}
							>
								{totalLessonsCount} {totalLessonsCount === 1 ? "Lesson" : "Lessons"}
							</span>
						</div>
						<p
							className="text-muted mb-0 leading-relaxed"
							style={{ fontSize: "0.78rem" }}
						>
							{course?.translation?.desc || activeLesson?.translation?.desc || "Structured comprehensive Islamic curriculum."}
						</p>
						<div
							className="mt-3 pt-3 d-flex align-items-center justify-content-between border-top"
							style={{
								borderColor: "rgba(194, 150, 83, 0.25)",
								fontSize: "0.75rem",
							}}
						>
							<span className="text-muted">
								Completed:{" "}
								<strong className="text-dark fw-bold">{completedCount}</strong>/
								{totalLessonsCount}
							</span>
							<button
								type="button"
								className="btn btn-link p-0 text-decoration-none fw-medium"
								style={{
									color: "var(--desert-terracotta)",
									fontSize: "0.75rem",
								}}
								onClick={resetProgress}
							>
								Reset
							</button>
						</div>
					</div>

					{/* Lesson Navigation List */}
					<div className="d-flex flex-column gap-1" id="lesson-nav-list">
						{allLessons.map((les, index) => {
							const isActive = activeLesson && (activeLesson.slug === les.slug || String(activeLesson.id) === String(les.id));
							const isDone = completedLessons.includes(les.slug);

							return (
								<Link
									key={les.slug || index}
									to={`/learn/${course?.slug || courseId}/${les.slug}`}
									onClick={() => setIsMobileSidebarOpen(false)}
									className={`lms-nav-item ${isActive ? "active" : ""}`}
								>
									<i
										className={`bi ${
											isDone ? "bi-check-circle-fill text-success" : "bi-circle text-muted"
										} fs-5 mt-0.5 flex-shrink-0`}
									></i>
									<div className="min-w-0 flex-grow-1">
										<div className="d-flex align-items-center justify-content-between gap-1">
											<span
												className="fw-semibold"
												style={{
													fontSize: "0.72rem",
													color: isActive
														? "var(--desert-terracotta)"
														: "var(--desert-muted)",
												}}
											>
												{les.number}
											</span>
										</div>
										<h6
											className={`text-truncate mb-0 mt-0.5 ${
												isActive ? "text-dark fw-bold" : "text-dark"
											}`}
											style={{
												fontSize: "0.875rem",
												fontWeight: isActive ? "700" : "600",
											}}
										>
											{les.title}
										</h6>
									</div>
								</Link>
							);
						})}
					</div>

					{/* AI Features Spotlight in Sidebar */}
					<div className="lms-spotlight-card">
						<div
							className="d-flex align-items-center gap-2 fw-bold text-dark mb-1.5"
							style={{ fontSize: "0.78rem" }}
						>
							<i
								className="bi bi-stars"
								style={{ color: "var(--desert-gold)" }}
							></i>
							<span>Smart AI Tools Available</span>
						</div>
						<p
							className="text-muted mb-0 leading-relaxed"
							style={{ fontSize: "0.72rem" }}
						>
							Interactive scriptural reflections, real-time knowledge checks, and scholastic AI Ustadh guidance.
						</p>
					</div>
				</aside>

				{/* Backdrop Overlay for mobile drawer */}
				<div
					className={`lms-sidebar-backdrop ${isMobileSidebarOpen ? "show" : ""} d-lg-none`}
					onClick={() => setIsMobileSidebarOpen(false)}
					aria-hidden="true"
				></div>

				{/* Center Main Viewport: Active Lesson Card & Tabs */}
				<main className="flex-grow-1 min-w-0 w-100">
					{activeLesson ? (
						<div className="d-flex flex-column gap-4">
							{/* Lesson Header Card */}
							<div className="lms-hero-card">
								{/* Watermark Calligraphy (contained inside card) */}
								<span className="lms-watermark" dir="rtl">
									{course?.arabic_title || "بِسْمِ اللَّهِ"}
								</span>

								{/* Badges */}
								<div className="d-flex flex-wrap align-items-center gap-2 mb-2 position-relative" style={{ zIndex: 1 }}>
									<span
										className="badge px-2.5 py-1 fw-bold rounded-pill text-uppercase"
										style={{ backgroundColor: "var(--desert-terracotta)", color: "#fff", fontSize: "0.72rem" }}
									>
										Lesson {activeLesson.number}
									</span>
									{isLessonLoading && (
										<span className="spinner-border spinner-border-sm text-muted ms-1" role="status" title="Syncing remote lesson data...">
											<span className="visually-hidden">Loading...</span>
										</span>
									)}
								</div>

								{/* Title & Subtitle */}
								<h2 className="fw-bold display-6 mb-2 text-dark position-relative" style={{ zIndex: 1 }}>
									{activeLesson.title}
								</h2>
								{activeLesson.subtitle && (
									<p className="text-muted fw-semibold mb-3 position-relative" style={{ zIndex: 1 }}>
										{activeLesson.subtitle}
									</p>
								)}

								{/* Arabic Vocalization Player Bar */}
								<div className="lms-audio-bar position-relative" style={{ zIndex: 1 }}>
									<button
										type="button"
										className="rounded-3 text-white shadow-xs d-flex align-items-center justify-content-center border-0 flex-shrink-0"
										style={{
											width: "40px",
											height: "40px",
											backgroundColor: "var(--desert-terracotta)",
											transition: "transform 0.2s ease",
										}}
										onClick={() => playAudioSample(activeLesson.title)}
										disabled={isPlayingAudio}
										aria-label="Listen to audio notes"
									>
										<i className={`bi ${isPlayingAudio ? "bi-soundwave" : "bi-volume-up-fill"} fs-5`}></i>
									</button>
									<div className="flex-grow-1" style={{ fontSize: "0.78rem" }}>
										<span className="fw-bold d-block text-dark">Arabic Vocalization & Audio Commentary</span>
										<span className="text-muted" style={{ fontSize: "0.72rem" }}>
											{isPlayingAudio ? "Playing audio recitation..." : "Click to listen to vocalized terminology and foundational verses"}
										</span>
									</div>
								</div>

								{/* Section Tabs (Overview, Key Notes, References, Quiz, Tutor, Notes) */}
								<div className="lms-tabs-container position-relative" style={{ zIndex: 1 }}>
									{[
										{ id: "overview", label: "Overview", icon: "bi-book" },
										{ id: "concepts", label: `Key Notes (${keyNotes.length})`, icon: "bi-card-checklist" },
										{ id: "references", label: `References (${references.length})`, icon: "bi-journal-richtext" },
										{ id: "quiz", label: "✨ Practice Quiz", icon: "bi-patch-question" },
										{ id: "tutor", label: "✨ Ask AI Ustadh", icon: "bi-chat-heart" },
										{ id: "notes", label: `Study Notes (${savedNotes.filter((n) => n.lessonSlug === activeLesson.slug).length})`, icon: "bi-pencil-square" },
									].map((tab) => (
										<button
											key={tab.id}
											type="button"
											className={`lms-tab-btn ${activeTab === tab.id ? "active" : ""}`}
											onClick={() => setActiveTab(tab.id)}
										>
											<i className={`bi ${tab.icon}`}></i>
											<span>{tab.label}</span>
										</button>
									))}
								</div>
							</div>

							{/* Tab Content Display */}
							<div className="tab-content-wrapper">
								{/* TAB: OVERVIEW */}
								{activeTab === "overview" && (
									<div
										className="p-4 p-md-5 bg-white rounded-4 border shadow-sm space-y-4"
										style={{ borderColor: "var(--desert-dune) !important" }}
									>
										<div className="pb-3 border-bottom mb-4">
											<h5 className="fw-bold text-dark d-flex align-items-center gap-2 mb-2">
												<i className="bi bi-feather" style={{ color: "var(--desert-terracotta)" }}></i>
												Lesson Content & Notes
											</h5>
											{activeLesson.content?.notes ? (
												<div
													className="text-muted mt-3"
													style={{ lineHeight: "1.8", fontSize: "1.02rem" }}
													dangerouslySetInnerHTML={{ __html: activeLesson.content.notes }}
												/>
											) : (
												<p className="text-muted mb-0" style={{ lineHeight: "1.75" }}>
													{activeLesson.subtitle || "Overview content for this lesson is currently being prepared."}
												</p>
											)}
										</div>

										{keyNotes.length > 0 && (
											<div>
												<h6 className="fw-bold text-uppercase text-muted small mb-3">Key Highlights</h6>
												<div className="row g-3">
													{keyNotes.map((kn, idx) => (
														<div key={idx} className="col-12 col-md-6">
															<div
																className="p-3.5 rounded-3 h-100"
																style={{ backgroundColor: "var(--desert-sand)", border: "1px solid var(--desert-dune)" }}
															>
																<span
																	className="badge mb-2 text-uppercase fw-bold"
																	style={{
																		backgroundColor: idx % 2 === 0 ? "var(--desert-terracotta)" : "var(--desert-gold)",
																		color: "#fff",
																	}}
																>
																	{kn.title}
																</span>
																<p className="small text-muted mb-0">{kn.desc}</p>
															</div>
														</div>
													))}
												</div>
											</div>
										)}
									</div>
								)}

								{/* TAB: KEY CONCEPTS / KEY NOTES */}
								{activeTab === "concepts" && (
									<div className="d-flex flex-column gap-3">
										{keyNotes.length === 0 ? (
											<div className="p-5 bg-white rounded-4 border text-center text-muted" style={{ borderColor: "var(--desert-dune)" }}>
												<i className="bi bi-card-checklist fs-2 text-warning mb-2 d-block"></i>
												<h6>No specific key notes recorded for this lesson yet.</h6>
											</div>
										) : (
											keyNotes.map((c, i) => (
												<div
													key={i}
													className="p-4 bg-white rounded-4 border shadow-sm"
													style={{ borderColor: "var(--desert-dune) !important" }}
												>
													<div className="d-flex align-items-start gap-3">
														<span
															className="rounded-3 d-flex align-items-center justify-content-center fw-bold text-white shadow-xs flex-shrink-0"
															style={{
																width: "36px",
																height: "36px",
																backgroundColor: i % 2 === 0 ? "var(--desert-terracotta)" : "var(--desert-gold)",
															}}
														>
															{i + 1}
														</span>
														<div>
															<h5 className="fw-bold text-dark mb-1">{c.title}</h5>
															<p className="text-muted mb-0 small" style={{ lineHeight: "1.7" }}>
																{c.desc}
															</p>
														</div>
													</div>
												</div>
											))
										)}
									</div>
								)}

								{/* TAB: REFERENCES (QURAN, HADITH & SCHOLARLY TEXTS) */}
								{activeTab === "references" && (
									<div className="d-flex flex-column gap-4">
										{references.length === 0 ? (
											<div className="p-5 bg-white rounded-4 border text-center text-muted" style={{ borderColor: "var(--desert-dune)" }}>
												<i className="bi bi-book fs-2 text-warning mb-2 d-block"></i>
												<h6>No classical references recorded for this lesson yet.</h6>
											</div>
										) : (
											references.map((refItem, i) => (
												<div
													key={i}
													className="p-4 p-md-5 bg-white rounded-4 border shadow-sm position-relative overflow-hidden"
													style={{ borderColor: "var(--desert-dune) !important" }}
												>
													{/* Card Header & Actions */}
													<div className="d-flex justify-content-between align-items-center flex-wrap gap-2 pb-3 border-bottom mb-3">
														<div className="d-flex align-items-center gap-2">
															<span
																className="badge px-3 py-1.5 rounded-pill fw-bold text-uppercase"
																style={{
																	backgroundColor: "var(--desert-terracotta)",
																	color: "#fff",
																}}
															>
																<i className="bi bi-journal-bookmark me-1"></i> Reference #{i + 1}
															</span>
															<h6 className="fw-bold text-dark mb-0">{refItem.title}</h6>
														</div>

														<div className="d-flex align-items-center flex-wrap gap-2">
															<button
																type="button"
																className="btn btn-sm btn-desert-outline rounded-pill px-2.5 py-1"
																style={{ fontSize: "0.78rem" }}
																onClick={() => triggerReferenceModal(refItem)}
															>
																<i className="bi bi-stars me-1 text-warning"></i>
																<span>Tadabbur Reflection</span>
															</button>
															<button
																type="button"
																className="btn btn-sm btn-light border rounded-circle"
																style={{ width: "30px", height: "30px" }}
																title="Copy Citation"
																onClick={() => copyQuote(`${refItem.title}\n${refItem.translations?.ar || ""}\n${refItem.simplified || ""}`)}
															>
																<i className="bi bi-copy"></i>
															</button>
														</div>
													</div>

													{/* Quran & Hadith Badges */}
													<div className="d-flex flex-wrap gap-2 small mb-3">
														{refItem.quran_references?.map((q, qIdx) => (
															<span key={qIdx} className="badge bg-secondary-subtle text-dark border">
																<i className="bi bi-book me-1 text-success"></i> Surah {q.surah_number}:{q.verse_no}
															</span>
														))}
														{refItem.hadith_references?.map((h, hIdx) => (
															<span key={hIdx} className="badge bg-warning-subtle text-dark border border-warning">
																<i className="bi bi-quote me-1 text-warning"></i> {h.book} #{h.hadith_number}
															</span>
														))}
													</div>

													{/* Arabic Calligraphy Script */}
													{refItem.translations?.ar && (
														<div
															className="p-3 p-md-4 rounded-4 mb-3"
															style={{
																background: "linear-gradient(135deg, rgba(245, 238, 226, 0.95) 0%, rgba(237, 225, 206, 0.65) 100%)",
																border: "1px solid var(--desert-dune)",
															}}
														>
															<p
																className="font-quranic text-end mb-0"
																dir="rtl"
																style={{
																	fontSize: "clamp(1.4rem, 4.5vw, 2.1rem)",
																	lineHeight: "2.3",
																	color: "var(--desert-night)",
																}}
															>
																{refItem.translations.ar}
															</p>
														</div>
													)}

													{/* Simplified Commentary / Translation */}
													{refItem.simplified && (
														<div
															className="ps-3 mb-3"
															style={{
																borderLeft: "3px solid var(--desert-terracotta)",
																color: "var(--desert-night)",
																fontSize: "1.05rem",
																lineHeight: "1.7",
															}}
														>
															"{refItem.simplified}"
														</div>
													)}

													{/* English translation */}
													{refItem.translations?.en && (
														<div className="pt-2 text-xs text-muted">
															<strong className="text-dark">Translation:</strong> {refItem.translations.en}
														</div>
													)}
												</div>
											))
										)}
									</div>
								)}

								{/* TAB: PRACTICE QUIZ */}
								{activeTab === "quiz" && (
									<div className="d-flex flex-column gap-4">
										{/* Quiz Header Bar */}
										<div
											className="p-4 bg-white rounded-4 border shadow-sm d-flex flex-column flex-sm-row justify-content-between align-items-center gap-3"
											style={{ borderColor: "var(--desert-dune) !important" }}
										>
											<div>
												<span
													className="badge text-uppercase fw-bold mb-1"
													style={{ backgroundColor: "var(--desert-terracotta)", color: "#fff" }}
												>
													Knowledge Evaluation
												</span>
												<h5 className="fw-bold text-dark mb-0">Assessment for Lesson {activeLesson.number}</h5>
												<small className="text-muted">
													Questions Answered: {Object.keys(quizSelectedAnswers).length}/{quizQuestions.length}
												</small>
											</div>
											<button
												type="button"
												className="btn btn-sm btn-desert-outline rounded-pill px-3 fw-bold"
												onClick={handleRegenerateQuiz}
												disabled={isQuizRegenerating}
											>
												<i className={`bi ${isQuizRegenerating ? "bi-arrow-repeat spin" : "bi-arrow-clockwise"} me-1`}></i>
												<span>Regenerate Quiz</span>
											</button>
										</div>

										{/* Questions List */}
										{quizQuestions.map((q, qIndex) => {
											const selectedOption = quizSelectedAnswers[qIndex];
											const isAnswered = selectedOption !== undefined;

											return (
												<div
													key={qIndex}
													className="p-4 p-md-5 bg-white rounded-4 border shadow-sm"
													style={{ borderColor: "var(--desert-dune) !important" }}
												>
													<div className="d-flex align-items-start gap-3 mb-3">
														<span
															className="rounded-3 d-flex align-items-center justify-content-center fw-bold text-white shadow-xs flex-shrink-0"
															style={{ width: "32px", height: "32px", backgroundColor: "var(--desert-night)" }}
														>
															{qIndex + 1}
														</span>
														<h5 className="fw-bold text-dark mb-0 pt-0.5">{q.question}</h5>
													</div>

													<div className="d-flex flex-column gap-2.5 ps-md-4 mt-3">
														{q.options.map((opt, optIndex) => {
															let btnStyle = {
																backgroundColor: "var(--desert-sand)",
																borderColor: "var(--desert-dune)",
																color: "var(--desert-night)",
															};

															if (isAnswered) {
																if (optIndex === q.correctIndex) {
																	btnStyle = {
																		backgroundColor: "rgba(25, 135, 84, 0.15)",
																		borderColor: "#198754",
																		color: "#0f5132",
																		fontWeight: "600",
																	};
																} else if (selectedOption === optIndex) {
																	btnStyle = {
																		backgroundColor: "rgba(220, 53, 69, 0.15)",
																		borderColor: "#dc3545",
																		color: "#842029",
																	};
																} else {
																	btnStyle = { opacity: "0.5" };
																}
															}

															return (
																<button
																	key={optIndex}
																	type="button"
																	className="btn text-start p-3 rounded-3 border d-flex align-items-center gap-3 transition-all"
																	style={btnStyle}
																	onClick={() => handleQuizSelect(qIndex, optIndex)}
																	disabled={isAnswered}
																>
																	<i
																		className={`bi ${
																			isAnswered
																				? optIndex === q.correctIndex
																					? "bi-check-circle-fill text-success fs-5"
																					: selectedOption === optIndex
																						? "bi-x-circle-fill text-danger fs-5"
																						: "bi-circle text-muted"
																				: "bi-circle text-muted"
																		}`}
																	></i>
																	<span className="small">{opt}</span>
																</button>
															);
														})}
													</div>

													{/* Review Explanation */}
													{isAnswered && (
														<div
															className="mt-3 p-3 rounded-3 small ps-md-4 ms-md-4"
															style={{
																backgroundColor: selectedOption === q.correctIndex ? "rgba(25, 135, 84, 0.08)" : "rgba(245, 238, 226, 0.9)",
																borderLeft: `4px solid ${selectedOption === q.correctIndex ? "#198754" : "var(--desert-gold)"}`,
															}}
														>
															<strong className="d-block text-dark mb-1">
																{selectedOption === q.correctIndex ? "Correct! Excellent grasp." : "Review Note:"}
															</strong>
															<span className="text-muted">{q.explanation}</span>
														</div>
													)}
												</div>
											);
										})}
									</div>
								)}

								{/* TAB: ASK AI USTADH */}
								{activeTab === "tutor" && (
									<div
										className="p-4 p-md-5 bg-white rounded-4 border shadow-sm d-flex flex-column gap-4"
										style={{ borderColor: "var(--desert-dune) !important" }}
									>
										<div className="pb-3 border-bottom">
											<div className="d-flex align-items-center gap-2 mb-1">
												<span
													className="badge rounded-pill fw-bold"
													style={{ backgroundColor: "var(--desert-night)", color: "var(--desert-sand)" }}
												>
													✨ Scholarly AI Guidance
												</span>
												<span className="small text-muted">Lesson {activeLesson.number}</span>
											</div>
											<h5 className="fw-bold text-dark mb-1">Ask Questions Regarding {activeLesson.title}</h5>
											<p className="text-muted small mb-0">
												Consult on terminology, contextual background, or practical reflections rooted in orthodox sources.
											</p>
										</div>

										{/* Suggested Prompts */}
										<div>
											<span className="small text-muted fw-bold text-uppercase d-block mb-2">Recommended Queries:</span>
											<div className="d-flex flex-wrap gap-2">
												{[
													`Summarize the primary message of ${activeLesson.title}`,
													`How do the key notes of this lesson apply to daily life?`,
													`What are the historical references cited in this lesson?`,
												].map((prompt, idx) => (
													<button
														key={idx}
														type="button"
														className="btn btn-sm text-start rounded-pill px-3 py-1.5 border"
														style={{
															backgroundColor: "var(--desert-sand)",
															borderColor: "var(--desert-dune)",
															color: "var(--desert-night)",
															fontSize: "0.8rem",
														}}
														onClick={() => askTutorDirect(prompt)}
													>
														<i className="bi bi-chat-quote me-1 text-warning"></i>
														"{prompt}"
													</button>
												))}
											</div>
										</div>

										{/* Chat Stream */}
										<div
											className="p-3 rounded-4 border d-flex flex-column gap-3 overflow-auto"
											style={{
												backgroundColor: "var(--desert-sand)",
												borderColor: "var(--desert-dune)",
												minHeight: "220px",
												maxHeight: "380px",
											}}
										>
											{currentTutorHistory.length === 0 ? (
												<div className="text-center py-5 text-muted my-auto">
													<i className="bi bi-chat-dots fs-1 d-block mb-2 text-warning"></i>
													<p className="small mb-0">No questions asked yet. Choose a suggested prompt above or type below!</p>
												</div>
											) : (
												currentTutorHistory.map((msg, i) => (
													<div
														key={i}
														className={`d-flex gap-2 ${msg.role === "user" ? "justify-content-end" : "justify-content-start"}`}
													>
														{msg.role === "model" && (
															<div
																className="rounded-circle d-flex align-items-center justify-content-center text-white flex-shrink-0"
																style={{ width: "32px", height: "32px", backgroundColor: "var(--desert-night)" }}
															>
																<i className="bi bi-stars small"></i>
															</div>
														)}
														<div
															className={`p-3 rounded-4 small ${
																msg.role === "user"
																	? "bg-dark text-white rounded-bottom-end-0 shadow-xs"
																	: "bg-white text-dark border rounded-bottom-start-0 shadow-xs"
															}`}
															style={{ maxWidth: "80%", lineHeight: "1.6" }}
															dangerouslySetInnerHTML={{ __html: msg.text }}
														/>
													</div>
												))
											)}
											{isTutorLoading && (
												<div className="d-flex gap-2 justify-content-start">
													<div
														className="rounded-circle d-flex align-items-center justify-content-center text-white flex-shrink-0"
														style={{ width: "32px", height: "32px", backgroundColor: "var(--desert-night)" }}
													>
														<i className="bi bi-stars small"></i>
													</div>
													<div className="p-3 rounded-4 bg-white border small text-muted">
														<span className="spinner-grow spinner-grow-sm me-1" role="status"></span>
														Consulting classical references...
													</div>
												</div>
											)}
											<div ref={tutorChatEndRef} />
										</div>

										{/* Input Box */}
										<form onSubmit={handleTutorSubmit} className="d-flex gap-2">
											<input
												type="text"
												className="form-control rounded-pill px-3.5 py-2.5"
												style={{
													backgroundColor: "var(--desert-sand)",
													borderColor: "var(--desert-dune)",
													fontSize: "0.88rem",
												}}
												placeholder="Ask about rulings, references, arabic roots, or reflections..."
												value={tutorInput}
												onChange={(e) => setTutorInput(e.target.value)}
											/>
											<button
												type="submit"
												className="btn btn-desert-primary rounded-pill px-4 fw-bold d-flex align-items-center gap-1.5 shadow-xs flex-shrink-0"
												disabled={isTutorLoading || !tutorInput.trim()}
											>
												<span>Ask</span>
												<i className="bi bi-send-fill small"></i>
											</button>
										</form>
									</div>
								)}

								{/* TAB: STUDY NOTES */}
								{activeTab === "notes" && (
									<div className="row g-4">
										{/* Note Taking Area */}
										<div className="col-lg-7">
											<div
												className="p-4 p-md-5 bg-white rounded-4 border shadow-sm h-100"
												style={{ borderColor: "var(--desert-dune) !important" }}
											>
												<h5 className="fw-bold text-dark mb-2">Lesson Study Notes</h5>
												<p className="text-muted small mb-3">
													Record key reflections or memorization notes for <strong>{activeLesson.title}</strong>.
												</p>
												<textarea
													className="form-control rounded-3 p-3 mb-3"
													rows="7"
													placeholder="Type your notes here..."
													style={{
														borderColor: "var(--desert-dune)",
														backgroundColor: "var(--desert-sand)",
														fontSize: "0.88rem",
													}}
													value={userNote}
													onChange={(e) => setUserNote(e.target.value)}
												></textarea>
												<button
													type="button"
													className="btn btn-desert-primary w-100 py-2.5 fw-bold rounded-3"
													onClick={handleSaveNote}
												>
													Save Lesson Notes
												</button>
											</div>
										</div>

										{/* Saved Notes List */}
										<div className="col-lg-5">
											<div
												className="p-4 bg-white rounded-4 border shadow-sm mb-3"
												style={{ borderColor: "var(--desert-dune) !important" }}
											>
												<h6 className="fw-bold text-dark mb-3">Saved Notes for this Course</h6>
												<div className="d-flex flex-column gap-2" style={{ maxHeight: "260px", overflowY: "auto" }}>
													{savedNotes.length === 0 ? (
														<small className="text-muted">No notes saved yet.</small>
													) : (
														savedNotes.map((n) => (
															<div
																key={n.id}
																className="p-2.5 rounded-3 bg-light border position-relative"
																style={{ borderLeft: "3px solid var(--desert-gold) !important" }}
															>
																<div className="d-flex justify-content-between align-items-start gap-1">
																	<strong className="small text-dark text-truncate">{n.lessonTitle}</strong>
																	<button
																		type="button"
																		className="btn btn-link text-danger p-0 small"
																		onClick={() => handleDeleteNote(n.id)}
																	>
																		<i className="bi bi-trash"></i>
																	</button>
																</div>
																<p className="small text-muted mb-0 mt-1" style={{ fontSize: "0.78rem" }}>
																	{n.text}
																</p>
															</div>
														))
													)}
												</div>
											</div>
										</div>
									</div>
								)}
							</div>

							{/* Bottom Lesson Pagination Controls */}
							<div
								className="lms-lesson-actions mt-4 pt-4 border-top d-flex flex-column flex-sm-row justify-content-between align-items-center gap-3"
								style={{ borderColor: "var(--desert-dune) !important" }}
							>
								{prevLesson ? (
									<Link
										to={`/learn/${course?.slug || courseId}/${prevLesson.slug}`}
										aria-label="Previous Lesson"
										className="btn btn-outline-secondary rounded-3 px-4 py-2.5 d-flex align-items-center gap-2 w-100 w-sm-auto justify-content-center fw-semibold text-dark shadow-xs"
										style={{ borderColor: "var(--desert-dune)", backgroundColor: "#FFFFFF" }}
									>
										<i className="bi bi-arrow-left"></i>
										<span className="lms-action-label">Previous Lesson</span>
									</Link>
								) : (
									<button
										type="button"
										className="btn btn-outline-secondary rounded-3 px-4 py-2.5 d-flex align-items-center gap-2 w-100 w-sm-auto justify-content-center disabled opacity-40"
										disabled
									>
										<i className="bi bi-arrow-left"></i>
										<span className="lms-action-label">Previous Lesson</span>
									</button>
								)}

								<button
									type="button"
									className={`btn rounded-3 px-5 py-2.5 fw-bold d-flex align-items-center justify-content-center gap-2 shadow-xs w-100 w-sm-auto ${
										isCurrentLessonDone
											? "btn-dark text-warning border border-secondary"
											: "btn-desert-primary text-white"
									}`}
									onClick={() => toggleCompletion(activeLesson.slug)}
								>
									<i className={`bi ${isCurrentLessonDone ? "bi-check2-all" : "bi-check-circle"}`}></i>
									<span>{isCurrentLessonDone ? "Lesson Completed" : "Mark as Complete"}</span>
								</button>

								{nextLesson ? (
									<Link
										to={`/learn/${course?.slug || courseId}/${nextLesson.slug}`}
										aria-label="Next Lesson"
										className="btn btn-outline-secondary rounded-3 px-4 py-2.5 d-flex align-items-center gap-2 w-100 w-sm-auto justify-content-center fw-semibold text-dark shadow-xs"
										style={{ borderColor: "var(--desert-dune)", backgroundColor: "#FFFFFF" }}
									>
										<span className="lms-action-label">Next Lesson</span>
										<i className="bi bi-arrow-right"></i>
									</Link>
								) : (
									<Link
										to={`/course/${course?.slug || courseId}`}
										aria-label="Complete Course"
										className="btn btn-desert-primary rounded-3 px-4 py-2.5 d-flex align-items-center gap-2 w-100 w-sm-auto justify-content-center fw-bold text-white shadow-xs"
									>
										<i className="bi bi-award-fill"></i>
										<span className="lms-action-label">Complete Course</span>
									</Link>
								)}
							</div>
						</div>
					) : null}
				</main>
			</div>

			{/* Interactive AI Modal (Tadabbur & Root Analysis) */}
			{modalData && (
				<div
					className="modal show d-block"
					tabIndex="-1"
					style={{ backgroundColor: "rgba(31, 27, 22, 0.75)", backdropFilter: "blur(5px)", zIndex: 1060 }}
				>
					<div className="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg mx-2 mx-sm-auto">
						<div className="modal-content rounded-4 border shadow-2xl overflow-hidden">
							<div
								className="modal-header py-3 px-3 px-sm-4"
								style={{
									backgroundColor: "var(--desert-sand)",
									borderBottom: "1px solid var(--desert-dune)",
								}}
							>
								<h5 className="modal-title fw-bold text-dark fs-6 mb-0">{modalData.title}</h5>
								<button
									type="button"
									className="btn-close"
									onClick={() => setModalData(null)}
									aria-label="Close"
								></button>
							</div>
							<div className="modal-body p-3 p-sm-4 text-start" style={{ maxHeight: "75vh", overflowY: "auto" }}>
								{modalData.content}
							</div>
							<div
								className="modal-footer py-2 px-3 px-sm-4"
								style={{
									backgroundColor: "var(--desert-sand)",
									borderTop: "1px solid var(--desert-dune)",
								}}
							>
								<button
									type="button"
									className="btn btn-sm btn-desert-primary rounded-pill px-4 fw-bold"
									onClick={() => setModalData(null)}
								>
									Close
								</button>
							</div>
						</div>
					</div>
				</div>
			)}
		</div>
	);
}
