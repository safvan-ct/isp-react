import { useRef, useState } from "react";
import useMachineTranslation from "../hooks/useMachineTranslation";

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
	const {
		texts: [narrator, heading, translation],
		isTranslating,
	} = useMachineTranslation(
		rootRef,
		[hadith.narrator, hadith.translatedHeading, hadith.translation],
		lang,
		showTranslation,
	);
	const hasTranslation = showTranslation && Boolean(translation);
	const isSplit = isSideBySide && hasTranslation;

	const handleCopy = () => {
		navigator.clipboard.writeText(
			[hadith.narrator, hadith.translation || hadith.text]
				.filter(Boolean)
				.join("\n"),
		);
		setIsCopied(true);
		setTimeout(() => setIsCopied(false), 2000);
	};

	return (
		<div ref={rootRef}>
			{(hadith.heading || (showTranslation && heading)) && (
				<div className="bab-header-card shadow-sm">
					{hadith.heading && (
						<div
							className="font-quranic fw-bold text-end"
							dir="rtl"
							lang="ar"
							style={{ fontSize: `${arabicSize * 1.1}px` }}
						>
							{hadith.heading}
						</div>
					)}
					{showTranslation && heading && (
						<h3
							className="fw-bold mb-0 mt-1"
							style={{ fontSize: `${translationSize * 1.2}px` }}
						>
							{heading}
						</h3>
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

				{showTranslation && narrator && (
					<div className="mb-3">
						<span
							className="isnad-pill"
							style={{ fontSize: `${translationSize * 0.9}px` }}
						>
							<i className="bi bi-diagram-3-fill"></i>
							<span>{narrator}</span>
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
