import { useState } from "react";
import { loadHadith, loadVerses } from "../services/lessonSources";
import SourceDialog from "./SourceDialog";

/** Title and text in the language of the lesson, else in English, else in the first one. */
const getText = ({ translations, title, simplified }, lang) => {
	const list = Array.isArray(translations) ? translations : [];
	const found =
		list.find((item) => item.lang === lang) ||
		list.find((item) => item.lang === "en") ||
		list[0];
	return {
		lang: found?.lang,
		title: found?.title || title,
		text: found?.text || simplified,
	};
};

/** What the button of a verse or hadith says and opens. Without `link` its place is not known. */
const toVerseSource = (verse) => ({
	key: `verse-${verse.id}`,
	label: `Quran ${verse.surah_number}:${verse.verse_no}${verse.verse_to ? `-${verse.verse_to}` : ""}`,
	load: () => loadVerses(verse),
	link: verse.surah_slug && {
		to: `/quran/${verse.surah_slug}`,
		state: { verseNumber: verse.verse_no },
		label: "Open in the Quran",
	},
});

const toHadithSource = (hadith) => ({
	key: `hadith-${hadith.id}`,
	label: `${hadith.collection || hadith.book} ${hadith.hadith_number}`,
	load: () => loadHadith(hadith),
	link: hadith.book_slug && {
		to: `/hadith/${hadith.book_slug}`,
		state: { hadithId: hadith.hadith_id },
		label: "Open in the book",
	},
});

/** Verses and hadiths of a lesson. A button shows the text in a popup. */
export default function LessonSources({ references, lang }) {
	const [openSource, setOpenSource] = useState(null);

	return (
		<>
			{references.map((reference) => {
				const { title, text, lang: textLang } = getText(reference, lang);
				const sources = [
					...(reference.quran_references || []).map(toVerseSource),
					...(reference.hadith_references || [])
						.filter((hadith) => hadith.hadith_number)
						.map(toHadithSource),
				];
				return (
					<div key={reference.id} className="lesson-source">
						<div className="lesson-source-text" lang={textLang}>
							<h3>{title}</h3>
							{text && <p>{text}</p>}
						</div>
						<div className="lesson-source-links">
							{sources.map((source) =>
								source.link ? (
									<button
										key={source.key}
										type="button"
										className="lesson-source-link"
										aria-haspopup="dialog"
										onClick={() => setOpenSource(source)}
									>
										{source.label}
										<i className="bi bi-arrows-angle-expand" aria-hidden="true"></i>
									</button>
								) : (
									<span key={source.key} className="lesson-source-link">
										{source.label}
									</span>
								),
							)}
						</div>
					</div>
				);
			})}

			{openSource && (
				<SourceDialog
					label={openSource.label}
					load={openSource.load}
					link={openSource.link}
					onClose={() => setOpenSource(null)}
				/>
			)}
		</>
	);
}
