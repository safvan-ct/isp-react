import { Link } from "react-router-dom";

/** Opens the previous or next book of the collection. Grey when there is none. */
export default function BookArrow({ direction, book, onOpen }) {
	const isNext = direction === "next";
	const icon = (
		<i className={`bi bi-chevron-${isNext ? "right" : "left"}`} aria-hidden="true"></i>
	);
	const label = isNext ? "Next book" : "Previous book";

	if (!book) {
		return (
			<button type="button" className="book-arrow" aria-label={label} disabled>
				{icon}
			</button>
		);
	}

	return (
		<Link
			to={`/hadith/${book.slug}`}
			className="book-arrow"
			aria-label={`${label}: ${book.name}`}
			title={`${label}: ${book.name}`}
			onClick={onOpen}
		>
			{icon}
		</Link>
	);
}
