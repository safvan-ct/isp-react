import { useState } from "react";
import { findHadithId } from "../services/hadithApi";

/** "12", "8 a" or "4513, 4514": the sources write hadith numbers as text. */
const isHadithNumber = (text) => /^\d[\d\s,]*[a-z]?$/i.test(text);

/**
 * Chapters of a book with a search field that also takes a hadith number.
 * A dropdown on desktop, a sheet on phones and tablets.
 *
 * @param {(hadithId: number) => void} onSelectHadith
 */
export default function ChapterSheet({
	book,
	chapters,
	onSelectChapter,
	onSelectHadith,
}) {
	const [term, setTerm] = useState("");
	const [isSearching, setIsSearching] = useState(false);
	const [message, setMessage] = useState("");

	const search = term.trim();
	const isNumber = isHadithNumber(search);
	const needle = search.toLowerCase();
	const shown = chapters.filter(
		(chapter) =>
			chapter.hadithCount > 0 &&
			(chapter.number.toLowerCase() === needle ||
				`${chapter.name} ${chapter.arabicName}`.toLowerCase().includes(needle)),
	);

	const goToNumber = async (e) => {
		e.preventDefault();
		if (!isNumber || isSearching) return;
		setIsSearching(true);
		setMessage("");
		try {
			const id = await findHadithId(book.slug, search);
			if (id) {
				onSelectHadith(id);
				return;
			}
			const range =
				book.hadithStart && book.hadithEnd
					? ` It has ${book.hadithStart} to ${book.hadithEnd}.`
					: "";
			setMessage(`Hadith ${search} is not in this book.${range}`);
		} catch {
			setMessage("The search failed. Please try again.");
		}
		setIsSearching(false);
	};

	return (
		<div className="surah-select-dropdown chapter-sheet overflow-auto">
			<form className="chapter-sheet-search" onSubmit={goToNumber}>
				<input
					type="text"
					className="form-control"
					enterKeyHint="search"
					autoComplete="off"
					placeholder={
						chapters.length > 0 ? "Chapter or hadith number" : "Hadith number"
					}
					aria-label="Search chapter name or hadith number"
					value={term}
					onChange={(e) => {
						setTerm(e.target.value);
						setMessage("");
					}}
				/>
				{isNumber && (
					<button
						type="submit"
						className="btn btn-desert-primary w-100 mt-2"
						disabled={isSearching}
					>
						{isSearching ? "Searching..." : `Go to hadith ${search}`}
					</button>
				)}
				{message && (
					<p className="small text-danger mb-0 mt-2" role="alert">
						{message}
					</p>
				)}
			</form>

			{shown.map((chapter) => (
				<button
					key={chapter.id}
					type="button"
					className="dropdown-item chapter-sheet-row"
					onClick={() => onSelectChapter(chapter)}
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
			{shown.length === 0 && !isNumber && search && (
				<p className="small text-muted text-center py-3 mb-0">
					{chapters.length > 0
						? "No chapters match your search."
						: "Type a hadith number."}
				</p>
			)}
		</div>
	);
}
