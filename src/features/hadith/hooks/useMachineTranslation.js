import { useEffect, useState } from "react";
import { translateText } from "../../../services/translateText";

/** True from the moment the element comes near the screen. Watches only while `active`. */
const useNearScreen = (ref, active) => {
	const [isNear, setIsNear] = useState(false);

	useEffect(() => {
		if (!active || isNear) return;
		const observer = new IntersectionObserver(
			([entry]) => entry.isIntersecting && setIsNear(true),
			{ rootMargin: "600px 0px" },
		);
		observer.observe(ref.current);
		return () => observer.disconnect();
	}, [ref, active, isNear]);

	return isNear;
};

const SEPARATOR = "\u0000";

/**
 * Google translation of the texts of a card. A book can have hundreds of cards,
 * so a card is translated only when it comes near the screen.
 *
 * @param {object} ref The element of the card
 * @param {string[]} texts An empty text stays empty
 * @param {string} from Language of the texts
 * @param {string} lang Wanted language; the same one gives the texts back unchanged
 * @param {boolean} active False while translations are switched off
 * @returns {{texts: string[], isTranslating: boolean}} In the same order; the given texts until the translation is there
 */
export default function useMachineTranslation(ref, texts, from, lang, active) {
	const [result, setResult] = useState(null);

	// One string, so that a new array with the same texts is not translated again
	const source = texts.join(SEPARATOR);
	const isWanted = active && lang !== from && texts.some(Boolean);
	const isNear = useNearScreen(ref, isWanted);
	const isReady = result?.lang === lang && result.source === source;
	const isTranslating = isWanted && isNear && !isReady;

	useEffect(() => {
		if (!isTranslating) return;
		let ignore = false;
		Promise.all(
			source.split(SEPARATOR).map((text) => translateText(text, from, lang)),
		).then((translated) => {
			if (!ignore) setResult({ lang, source, texts: translated });
		});
		return () => {
			ignore = true;
		};
	}, [isTranslating, source, from, lang]);

	return { texts: isReady && isWanted ? result.texts : texts, isTranslating };
}
