import { useRef } from "react";
import useMachineTranslation from "../hooks/useMachineTranslation";

/** Grey bar in place of a text that is being translated. */
const placeholder = (
	<span className="placeholder-glow d-block">
		<span className="placeholder col-8"></span>
	</span>
);

/**
 * Card above the first hadith of a chapter. Shows only what the chapter has.
 *
 * @param {string} number Also known when the chapter itself failed to load
 * @param {object} [chapter] From getHadithChapters()
 */
export default function ChapterHeading({
	number,
	chapter,
	lang,
	showTranslation,
	arabicSize,
	translationSize,
}) {
	const rootRef = useRef(null);
	const { name = "", intro = "", arabicName, arabicIntro, hadithCount } = chapter || {};
	const {
		texts: [shownName, shownIntro],
		isTranslating,
	} = useMachineTranslation(
		rootRef,
		[name, intro],
		chapter?.lang,
		lang,
		showTranslation,
	);
	// A chapter without Arabic keeps its name when translations are switched off
	const showName = name && (showTranslation || !arabicName);

	return (
		<div ref={rootRef} className="bab-header-card chapter-heading shadow-sm">
			<div className="chapter-heading-info">
				<span>{number && `Chapter ${number}`}</span>
				{hadithCount > 0 && (
					<span>
						{hadithCount} {hadithCount === 1 ? "Hadith" : "Ahadith"}
					</span>
				)}
			</div>

			{arabicName && (
				<div
					className="font-quranic fw-bold text-end"
					dir="rtl"
					lang="ar"
					style={{ fontSize: `${arabicSize * 1.1}px` }}
				>
					{arabicName}
				</div>
			)}
			{showName && (
				<h2 style={{ fontSize: `${translationSize * 1.2}px` }}>
					{isTranslating ? placeholder : shownName}
				</h2>
			)}

			{arabicIntro && (
				<p
					className="chapter-heading-arabic-intro font-quranic text-end"
					dir="rtl"
					lang="ar"
					style={{ fontSize: `${arabicSize * 0.9}px` }}
				>
					{arabicIntro}
				</p>
			)}
			{showTranslation && intro && (
				<p
					className="chapter-heading-intro"
					style={{ fontSize: `${translationSize}px` }}
				>
					{isTranslating ? placeholder : shownIntro}
				</p>
			)}
		</div>
	);
}
