import { Link } from "react-router-dom";

/** A label that opens its place on the site, or plain text when that is not known. */
function SourceLink({ to, state, children }) {
	if (!to) return <span className="lesson-source-link">{children}</span>;
	return (
		<Link to={to} state={state} className="lesson-source-link">
			{children}
			<i className="bi bi-arrow-right" aria-hidden="true"></i>
		</Link>
	);
}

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

/** Verses and hadiths of a lesson, with links to them. */
export default function LessonSources({ references, lang }) {
	const sources = references.map((reference) => {
		const { title, text, lang: textLang } = getText(reference, lang);
		return (
			<div key={reference.id} className="lesson-source">
				<h3 lang={textLang}>{title}</h3>
				{text && <p lang={textLang}>{text}</p>}
				<div className="d-flex flex-wrap gap-2">
					{reference.quran_references?.map((verse) => (
						<SourceLink
							key={verse.id}
							to={verse.surah_slug && `/quran/${verse.surah_slug}`}
							state={{ verseNumber: verse.verse_no }}
						>
							Quran {verse.surah_number}:{verse.verse_no}
							{verse.verse_to ? `-${verse.verse_to}` : ""}
						</SourceLink>
					))}
					{reference.hadith_references
						?.filter((hadith) => hadith.hadith_number)
						.map((hadith) => (
							<SourceLink
								key={hadith.id}
								to={hadith.book_slug && `/hadith/${hadith.book_slug}`}
								state={{ hadithId: hadith.hadith_id }}
							>
								{hadith.collection || hadith.book} {hadith.hadith_number}
							</SourceLink>
						))}
				</div>
			</div>
		);
	});

	return <div className="lesson-grid">{sources}</div>;
}
