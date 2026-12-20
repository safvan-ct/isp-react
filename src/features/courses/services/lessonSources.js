import { getSiteLanguage } from "../../../services/siteLanguage";
import { translateText } from "../../../services/translateText";
import { getHadith } from "../../hadith/services/hadithApi";
import { getVerse } from "../../quran/services/quranApi";

const MAX_VERSES = 10;

/**
 * Both give what the popup of a source shows:
 * {place, grade, isMachine, texts: [{id, number, arabic, narrator, translation, lang}]}
 */

/** The verses of `quran_references`: one, or a range such as 255 to 257. */
export const loadVerses = async ({ surah_slug, verse_no, verse_to }) => {
	const count = Math.min(Math.max((verse_to || verse_no) - verse_no + 1, 1), MAX_VERSES);
	const found = await Promise.all(
		Array.from({ length: count }, (_, index) => getVerse(surah_slug, verse_no + index)),
	);
	return {
		place: found[0].chapter.name,
		texts: found.map(({ verse }) => ({
			id: verse.verseKey,
			number: count > 1 ? verse.verseKey : "",
			arabic: verse.arabic,
			translation: verse.translation,
			lang: getSiteLanguage(),
		})),
	};
};

/** The hadith of `hadith_references`; by Google when it is not there in the language of the site. */
export const loadHadith = async ({ book_slug, hadith_number }) => {
	const { hadith, book } = await getHadith(book_slug, hadith_number);
	const lang = getSiteLanguage();
	const [narrator, translation] = await Promise.all([
		translateText(hadith.narrator, hadith.lang, lang),
		translateText(hadith.translation, hadith.lang, lang),
	]);
	const isMachine = translation !== hadith.translation; // unchanged when Google fails
	return {
		place: book.name,
		grade: hadith.grade,
		isMachine,
		texts: [
			{
				id: hadith.id,
				arabic: hadith.text,
				narrator,
				translation,
				lang: isMachine ? lang : hadith.lang,
			},
		],
	};
};
