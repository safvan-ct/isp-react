import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import CourseChapters from "../components/CourseChapters";
import ShareCourse from "../components/ShareCourse";
import { countOf } from "../services/countOf";
import { getCourseDetails } from "../services/coursesApi";

/** Slugs of the lessons that the visitor marked as completed on the lesson page. */
const getCompletedLessons = (courseId) => {
	try {
		const saved = JSON.parse(localStorage.getItem(`completed_lessons_${courseId}`));
		return Array.isArray(saved) ? saved : [];
	} catch {
		return [];
	}
};

export default function CourseDetailsPage() {
	const { courseId } = useParams();
	const [result, setResult] = useState(null);

	// A change of the site language reloads the page, so it needs no listener here
	useEffect(() => {
		let ignore = false;
		getCourseDetails(courseId)
			.then(
				(course) => ({ courseId, course }),
				(error) => ({ courseId, error }),
			)
			.then((loaded) => {
				if (!ignore) setResult(loaded);
			});
		return () => {
			ignore = true;
		};
	}, [courseId]);

	if (result?.courseId !== courseId) {
		return (
			<div className="container py-5 text-center" style={{ minHeight: "80vh" }}>
				<div className="spinner-border text-warning mt-5" role="status">
					<span className="visually-hidden">Loading course...</span>
				</div>
			</div>
		);
	}

	const { course, error } = result;

	if (!course) {
		return (
			<div className="container py-5 text-center" style={{ minHeight: "80vh" }}>
				<i className="bi bi-journal-x fs-1 text-muted" aria-hidden="true"></i>
				<p className="text-muted mt-3" role="alert">
					{error?.response?.status === 404
						? "This course does not exist, or is not available in your language yet."
						: "The course could not be loaded. Please try again later."}
				</p>
				<Link to="/courses" className="btn btn-desert-primary">
					All courses
				</Link>
			</div>
		);
	}

	const translation = course.translation || {};
	const { author, objectives } = translation;
	const title = translation.title || course.slug;
	const keyPoints = Array.isArray(translation.key_points) ? translation.key_points : [];

	const chapters = course.modules || [];
	const lessons = chapters.flatMap((chapter) => chapter.lessons || []);
	const completed = getCompletedLessons(courseId);
	const doneCount = lessons.filter((lesson) => completed.includes(lesson.slug)).length;
	const nextLesson =
		lessons.find((lesson) => !completed.includes(lesson.slug)) || lessons[0];
	const startChapter = chapters.find((chapter) => chapter.lessons?.includes(nextLesson));

	const canStart = nextLesson && !course.coming_soon;
	const allDone = doneCount > 0 && doneCount === lessons.length;
	// The weeks are for the whole course, so they wait until every chapter has lessons
	const moreComing = chapters.some((chapter) => !chapter.lessons?.length);

	let nextLabel = doneCount > 0 ? "Next lesson" : "First lesson";
	let startLabel = doneCount > 0 ? "Continue" : "Start learning";
	if (allDone) {
		nextLabel = moreComing ? "All ready lessons done" : "All lessons done";
		startLabel = "Read again";
	}

	const facts = [
		course.type,
		!moreComing && countOf(translation.duration, "week"),
		moreComing && lessons.length > 0
			? `${countOf(lessons.length, "lesson")} ready, more coming`
			: countOf(lessons.length, "lesson"),
		author?.name,
	].filter(Boolean);

	return (
		<main className="container course-page py-4 text-start">
			<nav aria-label="breadcrumb">
				<ol className="breadcrumb small">
					<li className="breadcrumb-item">
						<Link to="/">Home</Link>
					</li>
					<li className="breadcrumb-item">
						<Link to="/courses">Courses</Link>
					</li>
					<li className="breadcrumb-item active" aria-current="page">
						{title}
					</li>
				</ol>
			</nav>

			<section className="course-hero-banner mb-4">
				{course.arabic_title && (
					<div className="course-hero-watermark" dir="rtl" aria-hidden="true">
						{course.arabic_title}
					</div>
				)}
				<div className="row g-3 g-lg-4 align-items-center position-relative">
					<div className="col-lg-8">
						<h1 className="h2 fw-bold mb-2" lang={translation.lang}>
							{title}
						</h1>
						{course.arabic_title && (
							<p className="course-hero-arabic font-quranic" lang="ar" dir="rtl">
								{course.arabic_title}
							</p>
						)}
						{translation.desc && (
							<p className="opacity-75 mb-2" lang={translation.lang}>
								{translation.desc}
							</p>
						)}
						<p className="small fw-semibold mb-0">{facts.join(" · ")}</p>
					</div>

					<div className="col-lg-4">
						{canStart ? (
							<div className="course-next">
								<small>{nextLabel}</small>
								{!allDone && (
									<p className="fw-bold mb-0" lang={translation.lang}>
										{nextLesson.title}
									</p>
								)}
								{doneCount > 0 && (
									<div className="course-progress">
										<progress
											value={doneCount}
											max={lessons.length}
											aria-label="Lessons done"
										></progress>
										{doneCount} of {lessons.length}
									</div>
								)}
								<Link
									to={`/learn/${course.slug}/${nextLesson.slug}`}
									className="btn btn-desert-primary course-start"
								>
									{startLabel}
									<i className="bi bi-arrow-right ms-2" aria-hidden="true"></i>
								</Link>
							</div>
						) : (
							<button
								type="button"
								className="btn btn-desert-primary course-start"
								disabled
							>
								Coming soon
							</button>
						)}
					</div>
				</div>
			</section>

			{chapters.length > 0 && (
				<section className="mb-4">
					<h2 className="h5 fw-bold mb-3">Lessons</h2>
					<CourseChapters
						key={course.id}
						courseSlug={course.slug}
						chapters={chapters}
						done={completed}
						startId={startChapter?.id}
					/>
				</section>
			)}

			{keyPoints.length > 0 && (
				<section className="detail-card">
					<h2 className="h5 fw-bold mb-3">What you will learn</h2>
					<div className="row g-3">
						{keyPoints.map((point, index) => (
							<div key={index} className="col-md-6 d-flex gap-2">
								<i
									className="bi bi-check-circle-fill"
									style={{ color: "var(--desert-terracotta)" }}
									aria-hidden="true"
								></i>
								<div>
									<h3 className="h6 fw-bold mb-1">{point.topic}</h3>
									<small className="text-muted">{point.desc}</small>
								</div>
							</div>
						))}
					</div>
				</section>
			)}

			{objectives && (
				<section className="detail-card">
					<h2 className="h5 fw-bold mb-3">About this course</h2>
					<div
						className="text-muted"
						style={{ lineHeight: 1.75 }}
						dangerouslySetInnerHTML={{ __html: objectives }}
					/>
				</section>
			)}

			{(author?.desc || author?.certification) && (
				<section className="detail-card">
					<h2 className="h5 fw-bold mb-3">About the teacher</h2>
					<h3 className="h6 fw-bold mb-1">{author.name}</h3>
					{author.certification && (
						<p className="small text-muted mb-2">{author.certification}</p>
					)}
					{author.desc && <p className="text-muted mb-0">{author.desc}</p>}
				</section>
			)}

			<ShareCourse title={title} />
		</main>
	);
}
