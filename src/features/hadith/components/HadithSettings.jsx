const LANGUAGES = [
	{ code: "en", label: "EN", name: "English" },
	{ code: "ml", label: "ML", name: "Malayalam" },
	{ code: "hi", label: "HI", name: "Hindi" },
];

function Toggle({ id, label, checked, onChange }) {
	return (
		<div className="form-check form-switch mb-1">
			<input
				className="form-check-input"
				type="checkbox"
				id={id}
				checked={checked}
				onChange={() => onChange(!checked)}
			/>
			<label className="form-check-label small fw-semibold" htmlFor={id}>
				{label}
			</label>
		</div>
	);
}

function SizeSlider({ label, min, max, step, value, onChange }) {
	return (
		<label className="small text-muted d-block">
			<span className="d-flex justify-content-between">
				{label}
				<span className="fw-bold" style={{ color: "var(--desert-terracotta)" }}>
					{value}px
				</span>
			</span>
			<input
				type="range"
				className="form-range"
				min={min}
				max={max}
				step={step}
				value={value}
				onChange={(e) => onChange(parseInt(e.target.value, 10))}
			/>
		</label>
	);
}

/** Reader options of the hadith page. A dropdown on desktop, a sheet on phones and tablets. */
export default function HadithSettings({
	showTranslation,
	onShowTranslation,
	isSideBySide,
	onSideBySide,
	lang,
	onLang,
	arabicSize,
	onArabicSize,
	translationSize,
	onTranslationSize,
}) {
	return (
		<div className="settings-dropdown hadith-settings px-3 py-2 mt-1">
			<Toggle
				id="toggleHadithTranslation"
				label="Translation"
				checked={showTranslation}
				onChange={onShowTranslation}
			/>
			<Toggle
				id="toggleTwoSideView"
				label="Side-by-Side View"
				checked={isSideBySide}
				onChange={onSideBySide}
			/>

			{showTranslation && (
				<div className="d-flex align-items-center justify-content-between gap-3 mt-1">
					<span className="small fw-semibold">Language</span>
					<div className="lang-pills" role="group" aria-label="Language">
						{LANGUAGES.map((item) => (
							<button
								key={item.code}
								type="button"
								className={lang === item.code ? "active" : ""}
								aria-label={item.name}
								aria-pressed={lang === item.code}
								onClick={() => onLang(item.code)}
							>
								{item.label}
							</button>
						))}
					</div>
				</div>
			)}

			<hr className="my-2" style={{ borderColor: "var(--desert-dune)" }} />

			<SizeSlider
				label="Arabic Size"
				min={20}
				max={48}
				step={2}
				value={arabicSize}
				onChange={onArabicSize}
			/>
			{showTranslation && (
				<SizeSlider
					label="Translation Size"
					min={12}
					max={24}
					step={1}
					value={translationSize}
					onChange={onTranslationSize}
				/>
			)}
		</div>
	);
}
