import { useState } from "react";
import { findHadith } from "../services/hadithApi";

/**
 * Go to a hadith of the collection by its number, also in another book. Below its button on desktop, below the bar on
 * phones and tablets, where the keyboard would cover a sheet at the bottom.
 *
 * @param {(hadith: {id: number, bookSlug: string}) => void} onFound
 */
export default function FindHadith({ book, onFound }) {
	const [term, setTerm] = useState("");
	const [isSearching, setIsSearching] = useState(false);
	const [message, setMessage] = useState("");

	const number = term.trim();

	const find = async (e) => {
		e.preventDefault();
		if (!number || isSearching) return;
		setIsSearching(true);
		setMessage("");
		try {
			const hadith = await findHadith(book.collection, number, book.slug);
			if (hadith) {
				onFound(hadith);
				return;
			}
			setMessage(`Hadith ${number} is not in ${book.collection.name}.`);
		} catch {
			setMessage("The search failed. Please try again.");
		}
		setIsSearching(false);
	};

	return (
		<form className="find-hadith" onSubmit={find}>
			<div className="d-flex gap-2">
				<input
					type="text"
					className="form-control"
					placeholder="Hadith number"
					aria-label="Hadith number"
					enterKeyHint="go"
					autoComplete="off"
					autoFocus
					value={term}
					onChange={(e) => {
						setTerm(e.target.value);
						setMessage("");
					}}
				/>
				<button type="submit" disabled={isSearching}>
					{isSearching ? "..." : "Go"}
				</button>
			</div>
			{message && (
				<p className="small text-danger mb-0 mt-2" role="alert">
					{message}
				</p>
			)}
		</form>
	);
}
