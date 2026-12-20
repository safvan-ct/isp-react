import { useEffect, useRef, useState } from "react";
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

/** One hadith, with its own heading when the source gives it one. */
export default function HadithCard({
	hadith,
	lang,
	showTranslation,
	isSideBySide,
	arabicSize,
	translationSize,
	isHighlighted,
}) {
	const rootRef = useRef(null);
	const [isCopied, setIsCopied] = useState(false);
	const [machine, setMachine] = useState({ lang: "en", heading: "", text: "" });

	// A book can have hundreds of hadiths: translate only those that are being read
	const wantsMachine = lang !== "en" && showTranslation;
	const isNear = useNearScreen(rootRef, wantsMachine);
	const isTranslating = wantsMachine && isNear && machine.lang !== lang;

	useEffect(() => {
		if (!isTranslating) return;
		let ignore = false;
		Promise.all([
			translateText(hadith.translatedHeading, lang),
			translateText(hadith.translation, lang),
		]).then(([heading, text]) => {
			if (!ignore) setMachine({ lang, heading, text });
		});
		return () => {
			ignore = true;
		};
	}, [isTranslating, lang, hadith]);

	const hasMachine = lang !== "en" && machine.lang === lang;
	const heading = hasMachine ? machine.heading : hadith.translatedHeading;
	const translation = hasMachine ? machine.text : hadith.translation;
	const hasTranslation = showTranslation && Boolean(translation);
	const isSplit = isSideBySide && hasTranslation;

	const handleCopy = () => {
		const { narrator } = hadith;
		navigator.clipboard.writeText(
			`${narrator ? `Narrator: ${narrator}\n` : ""}${hadith.translation || hadith.text}`,
		);
		setIsCopied(true);
		setTimeout(() => setIsCopied(false), 2000);
	};

	return (
		<div ref={rootRef}>
			{(hadith.heading || (showTranslation && heading)) && (
				<div className="bab-header-card shadow-sm">
					{hadith.heading && (
						<div className="font-quranic fs-4 fw-bold text-end" dir="rtl">
							{hadith.heading}
						</div>
					)}
					{showTranslation && heading && (
						<h3 className="h5 fw-bold mb-0 mt-1">{heading}</h3>
					)}
				</div>
			)}

			<article
				className={`hadith-card shadow-sm ${isHighlighted ? "highlighted" : ""}`}
			>
				<div className="hadith-card-header d-flex align-items-center justify-content-between border-bottom pb-2 mb-4 gap-2">
					<div className="hadith-card-header-details d-flex align-items-center gap-2 flex-wrap">
						{hadith.number && (
							<span className="hadith-number">Hadith {hadith.number}</span>
						)}
						{hadith.grade && (
							<span className="grade-badge-sahih text-capitalize">
								{hadith.grade}
							</span>
						)}
						{hadith.volume && (
							<span className="small text-muted">Vol. {hadith.volume}</span>
						)}
					</div>
					<button
						type="button"
						className="hadith-action-btn"
						aria-label={isCopied ? "Copied" : "Copy text"}
						onClick={handleCopy}
					>
						<i
							className={`bi ${isCopied ? "bi-check2 text-success" : "bi-copy"}`}
						></i>
					</button>
				</div>

				{hadith.narrator && (
					<div className="mb-3">
						<span className="isnad-pill">
							<i className="bi bi-diagram-3-fill"></i>
							<span>
								Narrator: <strong>{hadith.narrator}</strong>
							</span>
						</span>
					</div>
				)}

				<div className={isSplit ? "row g-4 align-items-start" : ""}>
					{hadith.text && (
						<div className={isSplit ? "col-md-6 order-md-2" : "mb-4"}>
							<div
								className="hadith-arabic-text"
								dir="rtl"
								lang="ar"
								style={{ fontSize: `${arabicSize}px`, lineHeight: 1.8 }}
							>
								{hadith.text}
							</div>
						</div>
					)}
					{hasTranslation && (
						<div className={isSplit ? "col-md-6 order-md-1" : ""}>
							<div
								className="hadith-translation fw-medium"
								aria-busy={isTranslating}
								style={{ fontSize: `${translationSize}px` }}
							>
								{isTranslating ? (
									<span className="placeholder-glow d-block">
										<span className="placeholder col-12 mb-1"></span>
										<span className="placeholder col-10 mb-1"></span>
										<span className="placeholder col-8"></span>
									</span>
								) : (
									translation
								)}
							</div>
						</div>
					)}
				</div>
			</article>
		</div>
	);
}
