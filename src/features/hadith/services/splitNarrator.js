/**
 * Some sources, above all Sunnah.com, have no narrator field: there the narrator is the
 * opening phrase of the English translation. The rules below are strict on purpose.
 * When in doubt the text stays whole, because a wrong cut would change who says what.
 */

/** The phrase ends in a colon: "It was narrated that Anas said: ..." No quotation may start before it. */
const ENDS_IN_COLON = /^([^:"“”«]{3,200}?)\s*:\s+(?=\S)/;

/** The phrase ends in "that", and the Prophet follows: "It was narrated from Abu Hurairah that the Prophet said ..." */
const ENDS_IN_THAT =
	/^([^:"“”«]{3,195}? that)\s+(?=(?:the |allah['’`]s |god['’`]s )?(?:holy )?(?:prophet|messenger|apostle)\b)/i;

const NARRATION =
	/\b(narrated|narrates|reported|reports|related|relates|said|told|authority|transmitted|heard|quoted|informed|mentioned)\b/i;

/** The Prophet belongs to the hadith, not to its narrators. "I said" is already part of the story. */
const PART_OF_THE_HADITH = /ﷺ|prophet|messenger|apostle|\bI said\b/i;

/** Their full stop does not end a sentence: "'Umar b. al-Khattab". */
const ABBREVIATION = /\b(b|bt|ibn|dr|st|ra)\./gi;
const SENTENCE_END = /[.!?]\s+\S/;

const isNarrator = (phrase) =>
	NARRATION.test(phrase) &&
	!PART_OF_THE_HADITH.test(phrase) &&
	!SENTENCE_END.test(phrase.replace(ABBREVIATION, "$1"));

/**
 * @param {string} translation English text of a hadith
 * @returns {{narrator: string, text: string}} `narrator` is empty when the text stays whole
 */
export const splitNarrator = (translation) => {
	for (const pattern of [ENDS_IN_COLON, ENDS_IN_THAT]) {
		const match = translation.match(pattern);
		if (match && isNarrator(match[1])) {
			return {
				narrator: match[1].replace(/\s+/g, " "),
				text: translation.slice(match[0].length),
			};
		}
	}
	return { narrator: "", text: translation };
};
