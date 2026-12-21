import { useState, useEffect, useCallback, useRef } from "react";
import ListSearch from "../../../components/ListSearch";
import CourseCard from "../components/CourseCard";
import LanguageNote from "../components/LanguageNote";
import { getCourses } from "../services/coursesApi";
import { getSiteLanguage } from "../../../services/siteLanguage";
import { translateText } from "../../../services/translateText";

const TRANSLATION_LANGUAGES = [
	{ code: "en", label: "EN", name: "English" },
	{ code: "ml", label: "ML", name: "മലയാളം" },
	{ code: "hi", label: "HI", name: "हिन्दी" },
	{ code: "ar", label: "AR", name: "العربية" },
];

const LEVELS = [
	{ label: "All", value: "All" },
	{ label: "Beginner", value: "Beginner" },
	{ label: "Intermediate", value: "Intermediate" },
	{ label: "Advanced", value: "Advanced" },
];

/** Title and description in the language that the API sent. */
const getOwnText = ({ slug, translation }) => ({
	title: translation?.title || slug,
	desc: translation?.desc || "",
	lang: translation?.lang || "en",
});

/** The same text in another language, by Google. */
const getTranslatedText = async (course, lang) => {
	const own = getOwnText(course);
	const [title, desc] = await Promise.all([
		translateText(own.title, own.lang, lang),
		translateText(own.desc, own.lang, lang),
	]);
	return { title, desc, lang };
};

export default function CoursesPage() {
	// Courses & pagination state
	const [courses, setCourses] = useState([]);
	const [nextCursor, setNextCursor] = useState(null);
	const [listLang, setListLang] = useState(null); // the language the API answered in
	const [isLoading, setIsLoading] = useState(true);
	const [isLoadingMore, setIsLoadingMore] = useState(false);
	const [error, setError] = useState(null);

	// Filter & search state
	const [searchTerm, setSearchTerm] = useState("");
	const [activeCategory, setActiveCategory] = useState("All");

	// Google translation of titles and descriptions: {lang, courses, texts by course id}
	const [selectedLang, setSelectedLang] = useState(getSiteLanguage);
	const [translated, setTranslated] = useState(null);

	// Initial fetch
	const fetchInitialCourses = useCallback(async () => {
		setIsLoading(true);
		setError(null);
		try {
			const lang = getSiteLanguage();
			const res = await getCourses({ translation: lang });
			setCourses(res.courses);
			setListLang(res.lang);
			setNextCursor(res.nextCursor);
		} catch (err) {
			console.error("Failed to load courses:", err);
			setError(err.message || "Failed to load courses. Please try again.");
		} finally {
			setIsLoading(false);
		}
	}, []);

	// Initial load and language change listener
	useEffect(() => {
		fetchInitialCourses();

		const handleLangChange = () => {
			fetchInitialCourses();
		};

		window.addEventListener("siteLanguageChange", handleLangChange);
		return () => {
			window.removeEventListener("siteLanguageChange", handleLangChange);
		};
	}, [fetchInitialCourses]);

	// Translate the courses that are in another language than the chosen one
	const needsTranslation = courses.some(
		(course) => getOwnText(course).lang !== selectedLang,
	);
	const isTranslating =
		needsTranslation &&
		(translated?.lang !== selectedLang || translated.courses !== courses);

	useEffect(() => {
		if (!isTranslating) return;
		let ignore = false;
		Promise.all(
			courses.map(async (course) => [
				course.id,
				await getTranslatedText(course, selectedLang),
			]),
		).then((entries) => {
			if (ignore) return;
			setTranslated({
				lang: selectedLang,
				courses,
				texts: Object.fromEntries(entries),
			});
		});
		return () => {
			ignore = true;
		};
	}, [isTranslating, courses, selectedLang]);

	const getText = (course) =>
		(needsTranslation &&
			translated?.lang === selectedLang &&
			translated.texts[course.id]) ||
		getOwnText(course);

	// Load more (scroll pagination)
	const loadMore = useCallback(async () => {
		if (!nextCursor || isLoadingMore || isLoading) return;

		setIsLoadingMore(true);
		try {
			const res = await getCourses({ cursor: nextCursor, translation: listLang });
			setCourses((prev) => {
				const existingIds = new Set(prev.map((c) => c.id || c.slug));
				const newUnique = (res.courses || []).filter(
					(c) => !existingIds.has(c.id || c.slug),
				);
				return [...prev, ...newUnique];
			});
			setNextCursor(res.nextCursor);
		} catch (err) {
			console.error("Failed to load more courses:", err);
		} finally {
			setIsLoadingMore(false);
		}
	}, [nextCursor, isLoadingMore, isLoading, listLang]);

	// Infinite scroll observer
	const loadMoreRef = useRef(null);
	useEffect(() => {
		if (!nextCursor) return;
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries[0].isIntersecting) {
					loadMore();
				}
			},
			{ threshold: 0.1, rootMargin: "120px" },
		);

		const currentRef = loadMoreRef.current;
		if (currentRef) {
			observer.observe(currentRef);
		}

		return () => {
			if (currentRef) observer.unobserve(currentRef);
			observer.disconnect();
		};
	}, [nextCursor, loadMore]);

	// Filter courses client-side
	const filteredCourses = courses.filter((course) => {
		const matchesCategory =
			activeCategory === "All" ||
			course.type?.toLowerCase() === activeCategory.toLowerCase();

		const searchLower = searchTerm.toLowerCase().trim();
		if (!searchLower) return matchesCategory;

		const { title, desc } = getText(course);
		const matchesSearch = [
			title,
			desc,
			course.translation?.author?.name,
			course.translation?.author?.abbreviation,
			course.arabic_title,
			course.slug,
		].some((value) => value?.toLowerCase().includes(searchLower));

		return matchesCategory && matchesSearch;
	});

	return (
		<div style={{ backgroundColor: "var(--desert-sand)", minHeight: "80vh" }}>
			<main className="container py-4 text-start">
				<h1 className="visually-hidden">Courses</h1>
				<ListSearch
					value={searchTerm}
					onChange={setSearchTerm}
					placeholder="Search course"
					label="Search course by topic, title or scholar"
				/>

				{/* Banner: desktop only, its title is the h1 above */}
				<section className="courses-header-banner mb-3 d-none d-lg-block">
					<div className="h3 fw-bold mb-1" aria-hidden="true">
						Courses
					</div>
					<p className="mb-0 opacity-75">
						Learn Islam step by step, from the basics to advanced study.
					</p>
				</section>

				{/* Search and filters (sticky bar) */}
				<div className="app-list-bar sticky-filter-bar mb-3 py-2">
					<div className="row align-items-center g-3">
						<div className="col-lg-3 col-xl-4 d-none d-lg-block">
							<div className="search-input-group d-flex align-items-center p-1 bg-white rounded-3 border border-light">
								<i className="bi bi-search text-muted ms-2 me-2"></i>
								<input
									type="text"
									className="form-control border-0 shadow-none bg-transparent"
									placeholder="Search by topic, title or scholar"
									aria-label="Search course by topic, title or scholar"
									value={searchTerm}
									onChange={(e) => setSearchTerm(e.target.value)}
								/>
								{searchTerm && (
									<button
										type="button"
										className="btn btn-sm btn-link text-muted me-1 p-0 text-decoration-none"
										onClick={() => setSearchTerm("")}
										aria-label="Clear search"
									>
										<i className="bi bi-x-circle-fill"></i>
									</button>
								)}
							</div>
						</div>
						<div className="col-lg-9 col-xl-8">
							<div className="courses-filter-row d-flex flex-wrap align-items-center gap-3 justify-content-lg-end">
								<div
									className="d-flex align-items-center gap-2"
									role="group"
									aria-label="Level"
								>
									<span className="courses-filter-label d-none d-lg-inline">
										Level
									</span>
									{LEVELS.map((level) => (
										<button
											key={level.value}
											type="button"
											className={`filter-pill-btn border-0 ${activeCategory === level.value ? "active" : ""}`}
											aria-pressed={activeCategory === level.value}
											onClick={() => setActiveCategory(level.value)}
										>
											{level.label}
										</button>
									))}
								</div>

								<div className="d-flex align-items-center gap-2">
									<span className="courses-filter-label">
										{isTranslating ? (
											<span
												className="spinner-border"
												role="status"
												aria-label="Translating"
											></span>
										) : (
											<i className="bi bi-translate" aria-hidden="true"></i>
										)}
										Translate
									</span>
									<div
										className="lang-pills"
										role="group"
										aria-label="Translate titles and descriptions with Google"
									>
										{TRANSLATION_LANGUAGES.map((lang) => (
											<button
												key={lang.code}
												type="button"
												className={selectedLang === lang.code ? "active" : ""}
												aria-label={lang.name}
												aria-pressed={selectedLang === lang.code}
												title={lang.name}
												onClick={() => setSelectedLang(lang.code)}
											>
												{lang.label}
											</button>
										))}
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>

				{/* Error State */}
				{error && (
					<div className="alert alert-danger d-flex align-items-center justify-content-between my-4">
						<div className="d-flex align-items-center gap-2">
							<i className="bi bi-exclamation-triangle-fill fs-5"></i>
							<span>{error}</span>
						</div>
						<button
							className="btn btn-sm btn-outline-danger"
							onClick={fetchInitialCourses}
						>
							Retry
						</button>
					</div>
				)}

				{!isLoading && courses.length > 0 && (
					<LanguageNote
						lang={listLang}
						what="This list"
						isTranslated={selectedLang !== listLang}
						className="mb-2"
					/>
				)}

				{/* The API gives no total, so "+" while there are more to load */}
				<p className="courses-count" role="status">
					{!isLoading &&
						filteredCourses.length > 0 &&
						`${filteredCourses.length}${nextCursor ? "+" : ""} ${
							filteredCourses.length === 1 && !nextCursor ? "course" : "courses"
						}`}
				</p>

				{/* Courses Grid */}
				<div className="row g-3 g-lg-4">
					{isLoading &&
						[1, 2, 3].map((n) => (
							<div key={n} className="col-md-6 col-lg-4" aria-hidden="true">
								<div className="course-card placeholder-glow">
									<div className="d-flex align-items-center justify-content-between mb-3">
										<span className="course-icon placeholder"></span>
										<span className="placeholder col-3"></span>
									</div>
									<span className="placeholder col-8 mb-3"></span>
									<span className="placeholder col-12 mb-1"></span>
									<span className="placeholder col-10 mb-4"></span>
									<span className="placeholder col-6 mb-3"></span>
									<span className="placeholder col-12 py-3 rounded-3"></span>
								</div>
							</div>
						))}

					{!isLoading &&
						filteredCourses.map((course) => (
							<div key={course.id} className="col-md-6 col-lg-4">
								<CourseCard course={course} text={getText(course)} />
							</div>
						))}

					{!isLoading && !error && filteredCourses.length === 0 && (
						<div className="col-12 text-center py-5">
							<i
								className={`bi ${courses.length ? "bi-search" : "bi-journal-x"} fs-1 text-muted`}
								aria-hidden="true"
							></i>
							<p className="text-muted mt-3">
								{courses.length
									? "No course found for this search and level."
									: "There are no courses in this language yet."}
							</p>
							{courses.length > 0 && (
								<button
									type="button"
									className="btn btn-desert-outline btn-sm"
									onClick={() => {
										setSearchTerm("");
										setActiveCategory("All");
									}}
								>
									Show all courses
								</button>
							)}
						</div>
					)}
				</div>

				{/* Loading More Spinner */}
				{isLoadingMore && (
					<div className="text-center py-4">
						<div
							className="spinner-border spinner-border-sm text-warning me-2"
							role="status"
						>
							<span className="visually-hidden">Loading...</span>
						</div>
						<span className="text-muted small">Loading more courses...</span>
					</div>
				)}

				{/* Infinite scroll sentinel trigger */}
				<div ref={loadMoreRef} style={{ height: "20px", width: "100%" }} />
			</main>
		</div>
	);
}
