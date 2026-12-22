/**
 * A part of a lesson below its text, such as the key points. `note` is small text after the title.
 * `collapsible`: an accordion that starts closed; the title row opens and closes it.
 */
export default function LessonCard({ icon, title, note, collapsible, children }) {
	const heading = (
		<>
			<span className="course-icon" aria-hidden="true">
				<i className={`bi ${icon}`}></i>
			</span>
			<h2>{title}</h2>
			{note && <small>{note}</small>}
		</>
	);

	if (collapsible) {
		return (
			<details className="detail-card lesson-card-toggle">
				<summary className="lesson-card-title">
					{heading}
					<i className="bi bi-chevron-down lesson-card-chevron" aria-hidden="true"></i>
				</summary>
				{children}
			</details>
		);
	}

	return (
		<section className="detail-card">
			<div className="lesson-card-title">{heading}</div>
			{children}
		</section>
	);
}
