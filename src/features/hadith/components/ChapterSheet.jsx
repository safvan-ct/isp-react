import { useState } from "react";

/** A shorter list is quicker to read than to search. */
const MIN_CHAPTERS_FOR_SEARCH = 9;

/** Chapters of a book. A dropdown on desktop, a sheet on phones and tablets. */
export default function ChapterSheet({ chapters, onSelect }) {
	const [term, setTerm] = useState("");

	const needle = term.trim().toLowerCase();
	const withHadiths = chapters.filter((chapter) => chapter.hadithCount > 0);
	const shown = withHadiths.filter(
		(chapter) =>
			chapter.number.toLowerCase() === needle ||
			`${chapter.name} ${chapter.arabicName}`.toLowerCase().includes(needle),
	);

	return (
		<div className="surah-select-dropdown chapter-sheet overflow-auto">
			{withHadiths.length >= MIN_CHAPTERS_FOR_SEARCH && (
				<div className="chapter-sheet-search">
					<input
						type="text"
						className="form-control"
						enterKeyHint="search"
						autoComplete="off"
						placeholder="Search chapter"
						aria-label="Search chapter by name or number"
						value={term}
						onChange={(e) => setTerm(e.target.value)}
					/>
				</div>
			)}

			{shown.map((chapter) => (
				<button
					key={chapter.id}
					type="button"
					className="dropdown-item chapter-sheet-row"
					onClick={() => onSelect(chapter)}
				>
					<span className="chapter-sheet-number">{chapter.number}</span>
					{chapter.name ? (
						<span>{chapter.name}</span>
					) : (
						<span className="font-quranic" dir="rtl" lang="ar">
							{chapter.arabicName}
						</span>
					)}
				</button>
			))}
			{shown.length === 0 && (
				<p className="small text-muted text-center py-3 mb-0">
					No chapters match your search.
				</p>
			)}
		</div>
	);
}
