import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

/**
 * Lessons of the course, by chapter: beside the text on desktop, a drawer on phones and tablets.
 *
 * @param {object[]} chapters `modules` of the API
 * @param {string} activeSlug The lesson on the screen
 * @param {string[]} done Slugs of the finished lessons
 */
export default function LessonList({
	courseSlug,
	chapters,
	activeSlug,
	done,
	isOpen,
	onClose,
	onReset,
}) {
	const listRef = useRef(null);
	const activeRef = useRef(null);

	// In a long course, show the active lesson in the list; the page itself does not move
	useEffect(() => {
		if (!activeRef.current) return;
		const { offsetTop } = activeRef.current;
		listRef.current.scrollTop = offsetTop - listRef.current.clientHeight / 2;
	}, [activeSlug, isOpen]);

	return (
		<>
			<aside
				ref={listRef}
				className={`lms-sidebar ${isOpen ? "open" : ""}`}
				aria-label="Lessons of this course"
			>
				<div className="d-flex d-lg-none align-items-center justify-content-between mb-2">
					<span className="fw-bold">Lessons</span>
					<button
						type="button"
						className="btn btn-light border rounded-circle p-0"
						style={{ width: 40, height: 40 }}
						onClick={onClose}
						aria-label="Close the lesson list"
					>
						<i className="bi bi-x-lg" aria-hidden="true"></i>
					</button>
				</div>

				{chapters.map((chapter, index) => (
					<section key={chapter.id} className="lms-chapter">
						<h2>
							{index + 1}. {chapter.title}
						</h2>
						{!chapter.lessons?.length && <small>Coming soon</small>}
						{chapter.lessons?.map((lesson, lessonIndex) => {
							const isActive = lesson.slug === activeSlug;
							const isDone = done.includes(lesson.slug);
							return (
								<Link
									key={lesson.id}
									ref={isActive ? activeRef : null}
									to={`/learn/${courseSlug}/${lesson.slug}`}
									onClick={onClose}
									className={`lms-nav-item ${isActive ? "active" : ""}`}
									aria-current={isActive ? "page" : undefined}
								>
									<span className={`lesson-mark ${isDone ? "done" : ""}`}>
										{isDone ? (
											<i className="bi bi-check-lg" role="img" aria-label="Done"></i>
										) : (
											lessonIndex + 1
										)}
									</span>
									{lesson.title}
								</Link>
							);
						})}
					</section>
				))}

				{done.length > 0 && (
					<button type="button" className="lms-reset" onClick={onReset}>
						Reset progress
					</button>
				)}
			</aside>

			<div
				className={`lms-sidebar-backdrop d-lg-none ${isOpen ? "show" : ""}`}
				onClick={onClose}
				aria-hidden="true"
			></div>
		</>
	);
}
