/** A part of a lesson below its text, such as the key points. `note` is small text after the title. */
export default function LessonCard({ icon, title, note, children }) {
	return (
		<section className="detail-card">
			<div className="lesson-card-title">
				<span className="course-icon" aria-hidden="true">
					<i className={`bi ${icon}`}></i>
				</span>
				<h2>{title}</h2>
				{note && <small>{note}</small>}
			</div>
			{children}
		</section>
	);
}
