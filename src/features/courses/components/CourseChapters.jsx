import { useState } from "react";
import { Link } from "react-router-dom";
import { countOf } from "../services/countOf";

/**
 * Chapters of a course with their lessons; one chapter is open at a time.
 *
 * @param {string} courseSlug
 * @param {object[]} chapters `modules` of the API
 * @param {string[]} done Slugs of the finished lessons
 * @param {number} [startId] The chapter that is open at first
 */
export default function CourseChapters({ courseSlug, chapters, done, startId }) {
	const [openId, setOpenId] = useState(startId);

	return chapters.map((chapter, index) => {
		const lessons = chapter.lessons || [];
		const doneCount = lessons.filter((lesson) => done.includes(lesson.slug)).length;
		const isOpen = openId === chapter.id && lessons.length > 0;
		const listId = `chapter-${chapter.id}`;

		return (
			<div key={chapter.id} className="course-chapter">
				<h3 className="m-0">
					<button
						type="button"
						className="course-chapter-toggle"
						disabled={lessons.length === 0}
						aria-expanded={isOpen}
						aria-controls={listId}
						onClick={() => setOpenId(isOpen ? null : chapter.id)}
					>
						<span className="course-chapter-number">{index + 1}</span>
						<span className="flex-grow-1">{chapter.title}</span>
						<small>
							{lessons.length === 0
								? "Coming soon"
								: doneCount > 0
									? `${doneCount} of ${lessons.length} done`
									: countOf(lessons.length, "lesson")}
						</small>
						{lessons.length > 0 && (
							<i
								className={`bi bi-chevron-${isOpen ? "up" : "down"}`}
								aria-hidden="true"
							></i>
						)}
					</button>
				</h3>

				<div id={listId} hidden={!isOpen}>
					{lessons.map((lesson, lessonIndex) => {
						const isDone = done.includes(lesson.slug);
						return (
							<Link
								key={lesson.id}
								to={`/learn/${courseSlug}/${lesson.slug}`}
								className="lesson-row"
							>
								<span className={`lesson-mark ${isDone ? "done" : ""}`}>
									{isDone ? (
										<i className="bi bi-check-lg" role="img" aria-label="Done"></i>
									) : (
										lessonIndex + 1
									)}
								</span>
								<span className="flex-grow-1">
									<span className="d-block fw-semibold">{lesson.title}</span>
									{lesson.desc && (
										<small className="text-muted">{lesson.desc}</small>
									)}
								</span>
								<i className="bi bi-chevron-right" aria-hidden="true"></i>
							</Link>
						);
					})}
				</div>
			</div>
		);
	});
}
