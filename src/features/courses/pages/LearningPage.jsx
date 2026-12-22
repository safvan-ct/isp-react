import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import LanguageNote from "../components/LanguageNote";
import LessonCard from "../components/LessonCard";
import LessonList from "../components/LessonList";
import LessonNotes from "../components/LessonNotes";
import LessonQuiz from "../components/LessonQuiz";
import LessonSources from "../components/LessonSources";
import { countOf } from "../services/countOf";
import { getCourseDetails, getLessonDetails } from "../services/coursesApi";
import { getCompletedLessons, saveCompletedLessons } from "../services/progress";

/** `load(slug)` for each new slug: {data, error, loading}. Waits while there is no slug. */
const useLoaded = (load, slug) => {
	const [result, setResult] = useState(null);

	useEffect(() => {
		if (!slug) return;
		let ignore = false;
		load(slug)
			.then(
				(data) => ({ slug, data }),
				(error) => ({ slug, error }),
			)
			.then((loaded) => {
				if (!ignore) setResult(loaded);
			});
		return () => {
			ignore = true;
		};
	}, [load, slug]);

	if (!slug) return { loading: false };
	if (result?.slug !== slug) return { loading: true };
	return { data: result.data, error: result.error, loading: false };
};

/** A lesson as one page to read. Without a lesson in the address it shows the first one. */
export default function LearningPage() {
	const { courseId, lessonSlug } = useParams();
	const course = useLoaded(getCourseDetails, courseId);
	const chapters = course.data?.modules || [];
	const lessons = chapters.flatMap((chapter) => chapter.lessons || []);
	const slug = lessonSlug || lessons[0]?.slug;
	const { data: lesson, ...request } = useLoaded(getLessonDetails, slug);

	const [completed, setCompleted] = useState(() => getCompletedLessons(courseId));
	const [isListOpen, setIsListOpen] = useState(false);

	const saveCompleted = (slugs) => {
		setCompleted(slugs);
		saveCompletedLessons(courseId, slugs);
	};
	const resetProgress = () => {
		if (window.confirm("Mark all lessons of this course as not finished?")) {
			saveCompleted([]);
		}
	};

	const isLoading = request.loading || (!slug && course.loading);
	const error = request.error || course.error;
	const isMissing = !error || error.response?.status === 404;

	const coursePath = `/course/${courseId}`;
	const courseTitle = course.data?.translation?.title || lesson?.course?.title || "Course";
	const doneCount = lessons.filter((item) => completed.includes(item.slug)).length;

	const position = lessons.findIndex((item) => item.slug === slug);
	const previous = lessons[position - 1];
	const next = position >= 0 ? lessons[position + 1] : undefined;
	const isDone = completed.includes(slug);
	const nextLabel = next ? "Next lesson" : "Back to the course";

	const lang = lesson?.translation?.lang;
	const title = lesson?.translation?.title || lesson?.slug;
	const keyNotes = lesson?.content?.key_notes || [];
	const references = lesson?.references || [];
	const questions = lesson?.questions || [];

	return (
		<div className="text-start">
			<div className="lms-sub-bar">
				<div className="container d-flex align-items-center gap-3">
					{chapters.length > 0 && (
						<button
							type="button"
							className="btn btn-light border d-lg-none"
							onClick={() => setIsListOpen(true)}
							aria-label="Show the lessons of this course"
						>
							<i className="bi bi-list" aria-hidden="true"></i>
						</button>
					)}
					<Link to={coursePath} className="lms-course-link">
						<i className="bi bi-arrow-left me-2 d-none d-lg-inline" aria-hidden="true"></i>
						{courseTitle}
					</Link>
					{lessons.length > 0 && (
						<div className="course-progress mt-0 ms-auto">
							<progress
								className="d-none d-sm-block"
								value={doneCount}
								max={lessons.length}
								aria-label="Finished lessons"
							></progress>
							{doneCount} of {lessons.length} done
						</div>
					)}
				</div>
			</div>

			<div className="container lms-layout">
				{chapters.length > 0 && (
					<LessonList
						courseSlug={courseId}
						chapters={chapters}
						activeSlug={slug}
						done={completed}
						isOpen={isListOpen}
						onClose={() => setIsListOpen(false)}
						onReset={resetProgress}
					/>
				)}

				<main className="lesson-page">
					{isLoading && (
						<div className="detail-card text-center py-5">
							<div className="spinner-border text-warning" role="status">
								<span className="visually-hidden">Loading lesson...</span>
							</div>
						</div>
					)}

					{!isLoading && !lesson && (
						<div className="detail-card text-center py-5">
							<i className="bi bi-journal-x fs-1 text-muted" aria-hidden="true"></i>
							<p className="text-muted mt-3" role="alert">
								{isMissing
									? "This lesson does not exist, or is not available in your language yet."
									: "The lesson could not be loaded. Please try again later."}
							</p>
							<Link to={coursePath} className="btn btn-desert-primary">
								Back to the course
							</Link>
						</div>
					)}

					{lesson && (
						// With the key, the quiz and the notes start again for another lesson
						<article key={lesson.id}>
							<LanguageNote lang={lang} what="This lesson" className="mb-3" />

							<header className="course-hero-banner mb-3">
								{course.data?.arabic_title && (
									<div className="course-hero-watermark" dir="rtl" aria-hidden="true">
										{course.data.arabic_title}
									</div>
								)}
								<div className="position-relative">
									<p className="lesson-position">
										{position >= 0 && `Lesson ${position + 1} of ${lessons.length}`}
										{isDone && (
											<span>
												<i className="bi bi-check-circle-fill" aria-hidden="true"></i> Finished
											</span>
										)}
									</p>
									<h1 className="h2 fw-bold mb-1" lang={lang}>
										{title}
									</h1>
									{lesson.translation?.desc && (
										<p className="opacity-75 mb-0" lang={lang}>
											{lesson.translation.desc}
										</p>
									)}
								</div>
							</header>

							<section className="detail-card">
								{lesson.content?.notes ? (
									<div
										className="lesson-text"
										lang={lang}
										dangerouslySetInnerHTML={{ __html: lesson.content.notes }}
									/>
								) : (
									<p className="text-muted mb-0">The text of this lesson is not ready yet.</p>
								)}
							</section>

							{keyNotes.length > 0 && (
								<LessonCard icon="bi-lightbulb" title="Key points">
									<ol className="lesson-grid lesson-points" lang={lang}>
										{keyNotes.map((note, index) => (
											<li key={index}>
												<span className="course-chapter-number" aria-hidden="true">
													{index + 1}
												</span>
												<span>
													{note.title}
													{note.desc && (
														<small className="d-block text-muted">{note.desc}</small>
													)}
												</span>
											</li>
										))}
									</ol>
								</LessonCard>
							)}

							{references.length > 0 && (
								<LessonCard
									key={slug}
									icon="bi-book"
									title="From the Quran and Sunnah"
									note={countOf(references.length, "source")}
									collapsible
								>
									<LessonSources references={references} lang={lang} />
								</LessonCard>
							)}

							{questions.length > 0 && (
								<LessonQuiz key={slug} questions={questions} lang={lang} />
							)}

							<LessonCard icon="bi-pencil-square" title="My notes" note="Only on this device">
								<LessonNotes courseId={courseId} lessonSlug={slug} lessonTitle={title} />
							</LessonCard>

							<div className="lesson-actions">
								{previous && (
									<Link
										to={`/learn/${courseId}/${previous.slug}`}
										className="btn btn-desert-outline"
										aria-label="Previous lesson"
									>
										<i className="bi bi-arrow-left" aria-hidden="true"></i>
										<span className="d-none d-sm-inline ms-2">Previous</span>
									</Link>
								)}
								<Link
									to={next ? `/learn/${courseId}/${next.slug}` : coursePath}
									className="btn btn-desert-primary"
									onClick={() => {
										if (!isDone) saveCompleted([...completed, slug]);
									}}
								>
									{isDone ? nextLabel : `Done, ${nextLabel.toLowerCase()}`}
									<i className="bi bi-arrow-right ms-2" aria-hidden="true"></i>
								</Link>
							</div>
							{isDone && (
								<p className="lesson-finished">
									<i className="bi bi-check-circle-fill" aria-hidden="true"></i>
									Finished
									<button
										type="button"
										onClick={() => saveCompleted(completed.filter((item) => item !== slug))}
									>
										Undo
									</button>
								</p>
							)}
						</article>
					)}
				</main>
			</div>
		</div>
	);
}
