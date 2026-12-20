import { Link } from "react-router-dom";

const ICONS = {
	"fundamentals-of-islam": "bi-stars",
	fiqh: "bi-shield-check",
	akhlaq: "bi-heart-half",
	thareeq: "bi-hourglass-split",
	thafseer: "bi-journal-bookmark-fill",
	"judicial-laws": "bi-bank",
};

const LEVEL_ICONS = {
	intermediate: "bi-journal-text",
	advanced: "bi-mortarboard-fill",
};

const countOf = (number, unit) =>
	number > 0 ? `${number} ${unit}${number === 1 ? "" : "s"}` : "";

/**
 * A course in the list.
 *
 * @param {object} course As the API sends it
 * @param {{title: string, desc: string, lang: string}} text In the language that the visitor chose
 */
export default function CourseCard({ course, text }) {
	const { duration, chapters_count: chapters, author } = course.translation || {};
	const level = course.type?.toLowerCase();
	const icon = ICONS[course.slug] || LEVEL_ICONS[level] || "bi-book-half";
	const length = [countOf(duration, "week"), countOf(chapters, "chapter")]
		.filter(Boolean)
		.join(" · ");
	const direction = text.lang === "ar" ? "rtl" : "ltr";

	return (
		<article className="course-card">
			<div className="d-flex align-items-center justify-content-between mb-3">
				<span className="course-icon" aria-hidden="true">
					<i className={`bi ${icon}`}></i>
				</span>
				{course.type && (
					<span className={`level-badge badge-${level}`}>{course.type}</span>
				)}
			</div>

			<h2 className="h5 fw-bold mb-2" lang={text.lang} dir={direction}>
				{text.title}
			</h2>
			{course.arabic_title && course.arabic_title !== text.title && (
				<p className="course-arabic-title font-quranic" lang="ar" dir="rtl">
					{course.arabic_title}
				</p>
			)}
			<p className="course-desc" lang={text.lang} dir={direction}>
				{text.desc}
			</p>

			<div className="mt-auto">
				{length && (
					<p className="course-info">
						<i className="bi bi-clock" aria-hidden="true"></i>
						{length}
					</p>
				)}
				<p className="course-info">
					<span className="instructor-avatar" aria-hidden="true">
						{author?.abbreviation || "AAA"}
					</span>
					{author?.name || "Al-Athar Academy"}
				</p>
				{course.coming_soon ? (
					<button
						type="button"
						className="btn btn-desert-outline course-card-action"
						disabled
					>
						Coming soon
					</button>
				) : (
					<Link
						to={`/course/${course.slug}`}
						className="btn btn-desert-outline course-card-action"
						aria-label={`View course: ${text.title}`}
					>
						View course
						<i className="bi bi-arrow-right ms-2" aria-hidden="true"></i>
					</Link>
				)}
			</div>
		</article>
	);
}
