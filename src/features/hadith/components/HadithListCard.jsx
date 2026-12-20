import { Link } from "react-router-dom";

/**
 * One row of the collections list or of the books list. The whole card is the link.
 *
 * @param {string} [badge] Short number of a book; without it a book icon is shown
 * @param {string} [source] Where the collection comes from
 */
export default function HadithListCard({ to, badge, title, subtitle, info, source }) {
	return (
		<Link to={to} className="hadith-list-card">
			<span className="hadith-list-emblem" aria-hidden="true">
				{badge || <i className="bi bi-book"></i>}
			</span>
			<span className="hadith-list-text">
				<span className="hadith-list-title">{title}</span>
				{subtitle && <span className="hadith-list-subtitle">{subtitle}</span>}
				<span className="hadith-list-info">
					{info}
					{source && <span className="hadith-list-source">{source}</span>}
				</span>
			</span>
			<i className="bi bi-chevron-right" aria-hidden="true"></i>
		</Link>
	);
}
