import { getSiteLanguage } from "../../../services/siteLanguage";

const NAMES = { en: "English", ml: "Malayalam", hi: "Hindi" };

/**
 * Says that a text is shown in another language than the visitor's, because the API
 * has none in theirs. Nothing when `lang` is the visitor's language or unknown.
 *
 * @param {string} what Such as "This course"
 * @param {boolean} [isTranslated] Google translates it into the visitor's language
 */
export default function LanguageNote({ lang, what, isTranslated = false, className = "" }) {
	const siteLang = getSiteLanguage();
	if (!lang || lang === siteLang) return null;

	const siteName = NAMES[siteLang] || siteLang;
	const name = NAMES[lang] || lang;
	return (
		<p className={`language-note ${className}`}>
			<i className="bi bi-translate" aria-hidden="true"></i>
			{isTranslated
				? `${what} is not in ${siteName} yet: translated from ${name} by Google.`
				: `${what} is not in ${siteName} yet, so it is shown in ${name}.`}
		</p>
	);
}
