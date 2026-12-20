import { useEffect, useState } from "react";
import { translateText } from "../services/translateText";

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

/**
 * Google translation of the heading and text of a card. A book can have hundreds
 * of cards, so a card is translated only when it comes near the screen.
 *
 * @param {object} ref The element of the card
 * @param {string} heading
 * @param {string} text
 * @param {string} lang "en" gives the texts back unchanged
 * @param {boolean} active False while translations are switched off
 * @returns {{heading: string, text: string, isTranslating: boolean}} The given texts until the translation is there
 */
export default function useMachineTranslation(ref, heading, text, lang, active) {
	const [result, setResult] = useState(null);

	const isWanted = active && lang !== "en" && Boolean(heading || text);
	const isNear = useNearScreen(ref, isWanted);
	const isReady =
		result?.lang === lang &&
		result.source.heading === heading &&
		result.source.text === text;
	const isTranslating = isWanted && isNear && !isReady;

	useEffect(() => {
		if (!isTranslating) return;
		let ignore = false;
		Promise.all([translateText(heading, lang), translateText(text, lang)]).then(
			([newHeading, newText]) => {
				if (ignore) return;
				setResult({
					lang,
					source: { heading, text },
					heading: newHeading,
					text: newText,
				});
			},
		);
		return () => {
			ignore = true;
		};
	}, [isTranslating, heading, text, lang]);

	return isReady && isWanted
		? { heading: result.heading, text: result.text, isTranslating }
		: { heading, text, isTranslating };
}
